import faiss
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from pathlib import Path
import pickle
import json

from utils.helpers import setup_logging
from database.db_manager import DatabaseManager
from .embeddings import EmbeddingGenerator
from config.settings import Config

class DocumentRetriever:
    """Retrieve relevant documents using FAISS vector search"""
    
    def __init__(self, embedding_generator: Optional[EmbeddingGenerator] = None):
        self.logger = setup_logging('retriever')
        
        # Initialize embedding generator
        self.embedding_generator = embedding_generator or EmbeddingGenerator()
        self.embedding_dim = self.embedding_generator.embedding_dim
        
        # Initialize FAISS index
        self.index = None
        self.documents = []  # Store document metadata
        self.doc_ids = []    # Store document IDs for mapping
        
        # Try to load existing index
        self.index_path = Path(Config.VECTOR_DB_PATH) / 'faiss.index'
        self.metadata_path = Path(Config.VECTOR_DB_PATH) / 'metadata.pkl'
        
        self.load_index()
        
        self.logger.info(f"DocumentRetriever initialized with dimension {self.embedding_dim}")
    
    def create_index(self, index_type: str = 'flat'):
        """Create a new FAISS index"""
        if index_type == 'flat':
            self.index = faiss.IndexFlatL2(self.embedding_dim)
            self.logger.info("Created flat L2 index")
        elif index_type == 'ivf':
            # IVF index for larger datasets
            quantizer = faiss.IndexFlatL2(self.embedding_dim)
            nlist = 100  # number of clusters
            self.index = faiss.IndexIVFFlat(quantizer, self.embedding_dim, nlist)
            self.logger.info("Created IVF index")
        elif index_type == 'hnsw':
            # HNSW index for faster search
            self.index = faiss.IndexHNSWFlat(self.embedding_dim, 32)
            self.logger.info("Created HNSW index")
        else:
            self.index = faiss.IndexFlatL2(self.embedding_dim)
            self.logger.info(f"Created default flat index")
    
    def add_documents(self, 
                     documents: List[Dict[str, Any]],
                     embeddings: Optional[np.ndarray] = None):
        """Add documents to the index"""
        
        if not documents:
            self.logger.warning("No documents to add")
            return
        
        # Generate embeddings if not provided
        if embeddings is None:
            texts = [doc.get('content', '') or doc.get('title', '') for doc in documents]
            embeddings = self.embedding_generator.generate(texts)
        
        # Create index if it doesn't exist
        if self.index is None:
            self.create_index()
        
        # Add to index
        self.index.add(embeddings.astype('float32'))
        
        # Store metadata
        for i, doc in enumerate(documents):
            doc_id = doc.get('id', f"doc_{len(self.documents)}")
            self.doc_ids.append(doc_id)
            self.documents.append({
                'id': doc_id,
                'title': doc.get('title', ''),
                'content': doc.get('content', ''),
                'summary': doc.get('summary', ''),
                'url': doc.get('url', ''),
                'source': doc.get('source', ''),
                'published_at': doc.get('published_at', ''),
                'category': doc.get('category', '')
            })
        
        self.logger.info(f"Added {len(documents)} documents to index. Total: {len(self.documents)}")
        
        # Save index
        self.save_index()
    
    def search(self, 
              query: str, 
              k: int = 10,
              threshold: Optional[float] = None) -> List[Dict[str, Any]]:
        """Search for similar documents"""
        
        if self.index is None or self.index.ntotal == 0:
            self.logger.warning("No documents in index")
            return []
        
        # Generate query embedding
        query_embedding = self.embedding_generator.generate(query)
        query_embedding = query_embedding.astype('float32').reshape(1, -1)
        
        # Search
        k = min(k, self.index.ntotal)
        distances, indices = self.index.search(query_embedding, k)
        
        # Prepare results
        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx >= 0 and idx < len(self.documents):
                # Convert L2 distance to similarity score
                similarity = 1.0 / (1.0 + dist)
                
                # Apply threshold if specified
                if threshold and similarity < threshold:
                    continue
                
                doc = self.documents[idx].copy()
                doc['similarity'] = float(similarity)
                doc['distance'] = float(dist)
                results.append(doc)
        
        self.logger.debug(f"Search returned {len(results)} results for query: {query[:50]}...")
        return results
    
    def search_by_vector(self, 
                        embedding: np.ndarray, 
                        k: int = 10) -> List[Dict[str, Any]]:
        """Search using a vector instead of query text"""
        
        if self.index is None or self.index.ntotal == 0:
            return []
        
        # Ensure correct shape and type
        if len(embedding.shape) == 1:
            embedding = embedding.reshape(1, -1)
        embedding = embedding.astype('float32')
        
        # Search
        k = min(k, self.index.ntotal)
        distances, indices = self.index.search(embedding, k)
        
        # Prepare results
        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx >= 0 and idx < len(self.documents):
                similarity = 1.0 / (1.0 + dist)
                doc = self.documents[idx].copy()
                doc['similarity'] = float(similarity)
                doc['distance'] = float(dist)
                results.append(doc)
        
        return results
    
    def save_index(self):
        """Save FAISS index and metadata to disk"""
        try:
            # Create directory if it doesn't exist
            self.index_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Save FAISS index
            if self.index:
                faiss.write_index(self.index, str(self.index_path))
            
            # Save metadata
            metadata = {
                'documents': self.documents,
                'doc_ids': self.doc_ids,
                'total_docs': len(self.documents)
            }
            
            with open(self.metadata_path, 'wb') as f:
                pickle.dump(metadata, f)
            
            self.logger.info(f"Saved index with {len(self.documents)} documents")
            
        except Exception as e:
            self.logger.error(f"Failed to save index: {e}")
    
    def load_index(self) -> bool:
        """Load FAISS index and metadata from disk"""
        try:
            # Load FAISS index
            if self.index_path.exists():
                self.index = faiss.read_index(str(self.index_path))
                self.logger.info(f"Loaded FAISS index from {self.index_path}")
            else:
                self.logger.info("No existing index found")
                return False
            
            # Load metadata
            if self.metadata_path.exists():
                with open(self.metadata_path, 'rb') as f:
                    metadata = pickle.load(f)
                
                self.documents = metadata.get('documents', [])
                self.doc_ids = metadata.get('doc_ids', [])
                
                self.logger.info(f"Loaded metadata with {len(self.documents)} documents")
                return True
            else:
                self.logger.warning("No metadata file found")
                return False
                
        except Exception as e:
            self.logger.error(f"Failed to load index: {e}")
            return False
    
    def delete_index(self):
        """Delete the current index"""
        self.index = None
        self.documents = []
        self.doc_ids = []
        
        # Remove files
        if self.index_path.exists():
            self.index_path.unlink()
        if self.metadata_path.exists():
            self.metadata_path.unlink()
        
        self.logger.info("Deleted index")
    
    def get_stats(self) -> Dict:
        """Get retriever statistics"""
        return {
            'total_documents': len(self.documents),
            'index_type': type(self.index).__name__ if self.index else None,
            'embedding_dimension': self.embedding_dim,
            'index_size': self.index.ntotal if self.index else 0,
            'index_path': str(self.index_path),
            'metadata_path': str(self.metadata_path)
        }
    
    def build_from_database(self, 
                           db_manager: DatabaseManager,
                           limit: int = 1000,
                           recreate: bool = False):
        """Build index from database articles"""
        
        if recreate:
            self.delete_index()
            self.create_index()
        
        # Fetch articles from database
        articles = db_manager.get_articles(limit=limit)
        
        if not articles:
            self.logger.warning("No articles found in database")
            return
        
        self.logger.info(f"Building index from {len(articles)} articles")
        
        # Prepare documents
        documents = []
        for article in articles:
            # Combine title and content for better search
            content = article.get('content', '') or article.get('summary', '')
            text = article.get('title', '') + " " + content
            
            documents.append({
                'id': article.get('id'),
                'title': article.get('title'),
                'content': text,
                'summary': article.get('summary'),
                'url': article.get('url'),
                'source': article.get('source'),
                'published_at': article.get('published_at'),
                'category': article.get('category')
            })
        
        # Add to index
        self.add_documents(documents)