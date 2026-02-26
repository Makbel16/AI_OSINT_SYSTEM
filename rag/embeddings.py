import json
import numpy as np
from typing import List, Dict, Any, Optional, Union
from sentence_transformers import SentenceTransformer
import torch
from pathlib import Path
import pickle
from tqdm import tqdm

from utils.helpers import setup_logging, chunk_text
from config.settings import Config

class EmbeddingGenerator:
    """Generate embeddings for text using sentence transformers"""
    
    def __init__(self, model_name: Optional[str] = None):
        self.logger = setup_logging('embeddings')
        
        # Set model name
        self.model_name = model_name or Config.EMBEDDING_MODEL
        
        # Check for CUDA
        self.device = 'cuda' if torch.cuda.is_available() else 'cpu'
        self.logger.info(f"Using device: {self.device}")
        
        # Load model
        try:
            self.model = SentenceTransformer(self.model_name)
            self.model.to(self.device)
            self.embedding_dim = self.model.get_sentence_embedding_dimension()
            self.logger.info(f"Loaded model: {self.model_name} (dim={self.embedding_dim})")
        except Exception as e:
            self.logger.error(f"Failed to load model: {e}")
            raise
    
    def generate(self, text: Union[str, List[str]], batch_size: int = 32) -> np.ndarray:
        """Generate embeddings for text(s)"""
        try:
            if isinstance(text, str):
                texts = [text]
            else:
                texts = text
            
            # Generate embeddings
            embeddings = self.model.encode(
                texts,
                batch_size=batch_size,
                show_progress_bar=len(texts) > 100,
                convert_to_numpy=True
            )
            
            self.logger.debug(f"Generated {len(embeddings)} embeddings with shape {embeddings.shape}")
            
            if isinstance(text, str):
                return embeddings[0]
            return embeddings
            
        except Exception as e:
            self.logger.error(f"Embedding generation failed: {e}")
            raise
    
    def generate_with_chunks(self, 
                           text: str, 
                           chunk_size: int = None,
                           overlap: int = None) -> List[Dict[str, Any]]:
        """Generate embeddings for text chunks"""
        
        chunk_size = chunk_size or Config.CHUNK_SIZE
        overlap = overlap or Config.CHUNK_OVERLAP
        
        # Split text into chunks
        chunks = chunk_text(text, chunk_size, overlap)
        
        if not chunks:
            return []
        
        # Generate embeddings for chunks
        embeddings = self.generate(chunks)
        
        # Prepare results
        results = []
        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            results.append({
                'chunk_index': i,
                'chunk_text': chunk,
                'embedding': embedding.tolist(),
                'chunk_size': len(chunk.split())
            })
        
        self.logger.info(f"Generated {len(results)} chunk embeddings")
        return results
    
    def generate_batch(self, 
                      texts: List[str], 
                      batch_size: int = 32,
                      show_progress: bool = True) -> np.ndarray:
        """Generate embeddings for multiple texts in batches"""
        
        all_embeddings = []
        
        # Process in batches
        for i in tqdm(range(0, len(texts), batch_size), 
                     disable=not show_progress,
                     desc="Generating embeddings"):
            batch_texts = texts[i:i + batch_size]
            batch_embeddings = self.generate(batch_texts)
            all_embeddings.append(batch_embeddings)
        
        # Concatenate all batches
        if all_embeddings:
            return np.vstack(all_embeddings)
        return np.array([])
    
    def compute_similarity(self, 
                          embedding1: np.ndarray, 
                          embedding2: np.ndarray) -> float:
        """Compute cosine similarity between two embeddings"""
        # Normalize embeddings
        emb1_norm = embedding1 / np.linalg.norm(embedding1)
        emb2_norm = embedding2 / np.linalg.norm(embedding2)
        
        # Compute cosine similarity
        similarity = np.dot(emb1_norm, emb2_norm)
        return float(similarity)
    
    def compute_similarity_matrix(self, embeddings: np.ndarray) -> np.ndarray:
        """Compute similarity matrix for multiple embeddings"""
        # Normalize embeddings
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        normalized = embeddings / norms
        
        # Compute similarity matrix
        similarity_matrix = np.dot(normalized, normalized.T)
        return similarity_matrix
    
    def save_embeddings(self, 
                       embeddings: np.ndarray, 
                       filepath: Union[str, Path]):
        """Save embeddings to file"""
        filepath = Path(filepath)
        filepath.parent.mkdir(parents=True, exist_ok=True)
        
        with open(filepath, 'wb') as f:
            pickle.dump({
                'embeddings': embeddings,
                'model_name': self.model_name,
                'dimension': self.embedding_dim
            }, f)
        
        self.logger.info(f"Saved embeddings to {filepath}")
    
    def load_embeddings(self, filepath: Union[str, Path]) -> np.ndarray:
        """Load embeddings from file"""
        filepath = Path(filepath)
        
        with open(filepath, 'rb') as f:
            data = pickle.load(f)
        
        self.logger.info(f"Loaded embeddings from {filepath}")
        return data['embeddings']
    
    def get_model_info(self) -> Dict:
        """Get information about the embedding model"""
        return {
            'model_name': self.model_name,
            'embedding_dimension': self.embedding_dim,
            'device': self.device,
            'max_sequence_length': self.model.max_seq_length,
            'model_size': sum(p.numel() for p in self.model.parameters())
        }