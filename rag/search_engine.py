from typing import List, Dict, Any, Optional, Union
from datetime import datetime, timedelta
import json

from .embeddings import EmbeddingGenerator
from .retriever import DocumentRetriever
from database.db_manager import DatabaseManager
from utils.helpers import setup_logging, chunk_text
from config.settings import Config

class RAGSearchEngine:
    """
    Retrieval-Augmented Generation (RAG) Search Engine
    Combines vector search with optional LLM-based answer generation
    """
    
    def __init__(self, 
                 embedding_generator: Optional[EmbeddingGenerator] = None,
                 retriever: Optional[DocumentRetriever] = None,
                 db_manager: Optional[DatabaseManager] = None):
        
        self.logger = setup_logging('rag_engine')
        
        # Initialize components
        self.embedding_generator = embedding_generator or EmbeddingGenerator()
        self.retriever = retriever or DocumentRetriever(self.embedding_generator)
        self.db_manager = db_manager or DatabaseManager()
        
        # Settings
        self.top_k = Config.TOP_K_RESULTS
        self.chunk_size = Config.CHUNK_SIZE
        self.chunk_overlap = Config.CHUNK_OVERLAP
        
        self.logger.info("RAGSearchEngine initialized")
    
    def search(self, 
              query: str,
              k: Optional[int] = None,
              filters: Optional[Dict] = None,
              return_chunks: bool = False) -> Dict[str, Any]:
        """
        Perform semantic search with optional filters
        
        Args:
            query: Search query
            k: Number of results to return
            filters: Optional filters (date range, sources, categories)
            return_chunks: Whether to return text chunks instead of full articles
        
        Returns:
            Dictionary with search results and metadata
        """
        
        k = k or self.top_k
        
        self.logger.info(f"Searching for: '{query}'")
        
        # Step 1: Retrieve relevant documents
        results = self.retriever.search(query, k=k)
        
        # Step 2: Apply filters if specified
        if filters:
            results = self._apply_filters(results, filters)
        
        # Step 3: Format results
        formatted_results = self._format_results(results, return_chunks)
        
        # Step 4: Get query embedding for reference
        query_embedding = self.embedding_generator.generate(query).tolist()
        
        return {
            'query': query,
            'total_results': len(formatted_results),
            'results': formatted_results,
            'query_embedding': query_embedding[:10] + ['...'] if len(query_embedding) > 10 else query_embedding,
            'search_time': datetime.now().isoformat(),
            'filters_applied': filters or {}
        }
    
    def search_with_context(self,
                           query: str,
                           k: Optional[int] = None,
                           max_context_length: int = 2000) -> Dict[str, Any]:
        """
        Search and return results with combined context for LLM
        
        Returns:
            Dictionary with context string ready for LLM
        """
        
        k = k or self.top_k
        results = self.retriever.search(query, k=k)
        
        # Build context string
        context_parts = []
        sources = []
        
        for i, result in enumerate(results, 1):
            # Truncate content if needed
            content = result.get('content', '') or result.get('summary', '')
            if len(content) > max_context_length // k:
                content = content[:max_context_length // k] + "..."
            
            context_parts.append(f"[{i}] {result['title']}\n{content}\n")
            sources.append({
                'title': result['title'],
                'url': result.get('url', ''),
                'source': result.get('source', ''),
                'similarity': result.get('similarity', 0)
            })
        
        context = "\n---\n".join(context_parts)
        
        return {
            'query': query,
            'context': context,
            'sources': sources,
            'result_count': len(results)
        }
    
    def generate_answer(self,
                       query: str,
                       use_openai: bool = False,
                       openai_api_key: Optional[str] = None) -> Dict[str, Any]:
        """
        Generate an answer using RAG + optional LLM
        
        Note: OpenAI integration requires API key
        """
        
        # Get context
        context_data = self.search_with_context(query)
        
        if not use_openai or not (openai_api_key or Config.OPENAI_API_KEY):
            # Return just the context without LLM
            return {
                'query': query,
                'answer': "LLM generation not enabled. Here are relevant articles:",
                'context': context_data['context'],
                'sources': context_data['sources'],
                'mode': 'context_only'
            }
        
        try:
            # Use OpenAI to generate answer
            import openai
            
            api_key = openai_api_key or Config.OPENAI_API_KEY
            openai.api_key = api_key
            
            prompt = f"""Based on the following news articles, answer the question concisely.

Context:
{context_data['context']}

Question: {query}

Answer:"""
            
            response = openai.ChatCompletion.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful news analyst. Answer questions based on the provided articles."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=300
            )
            
            answer = response.choices[0].message.content
            
            return {
                'query': query,
                'answer': answer,
                'sources': context_data['sources'],
                'mode': 'llm_generated',
                'model': 'gpt-3.5-turbo'
            }
            
        except Exception as e:
            self.logger.error(f"LLM generation failed: {e}")
            return {
                'query': query,
                'error': str(e),
                'context': context_data['context'],
                'sources': context_data['sources'],
                'mode': 'error_fallback'
            }
    
    def hybrid_search(self,
                     query: str,
                     keyword_weight: float = 0.3,
                     semantic_weight: float = 0.7,
                     k: Optional[int] = None) -> Dict[str, Any]:
        """
        Hybrid search combining keyword and semantic search
        
        Args:
            query: Search query
            keyword_weight: Weight for keyword search results
            semantic_weight: Weight for semantic search results
            k: Number of results
        """
        
        k = k or self.top_k
        
        # Semantic search
        semantic_results = self.retriever.search(query, k=k*2)
        
        # Keyword search (using database)
        keyword_results = self.db_manager.search_articles(query, limit=k*2)
        
        # Combine and rank results
        combined = {}
        
        # Add semantic results with weights
        for i, result in enumerate(semantic_results):
            doc_id = result.get('id', result.get('url', str(i)))
            similarity = result.get('similarity', 0.5)
            combined[doc_id] = {
                **result,
                'score': similarity * semantic_weight,
                'semantic_score': similarity,
                'keyword_score': 0
            }
        
        # Add keyword results with weights
        for i, result in enumerate(keyword_results):
            doc_id = result.get('id', result.get('url', str(i)))
            # Calculate keyword score based on position
            keyword_score = 1.0 - (i / (len(keyword_results) * 2))
            
            if doc_id in combined:
                combined[doc_id]['score'] += keyword_score * keyword_weight
                combined[doc_id]['keyword_score'] = keyword_score
            else:
                combined[doc_id] = {
                    **result,
                    'score': keyword_score * keyword_weight,
                    'semantic_score': 0,
                    'keyword_score': keyword_score
                }
        
        # Sort by combined score
        results = sorted(combined.values(), key=lambda x: x['score'], reverse=True)[:k]
        
        return {
            'query': query,
            'total_results': len(results),
            'results': results,
            'search_type': 'hybrid',
            'weights': {
                'semantic': semantic_weight,
                'keyword': keyword_weight
            }
        }
    
    def search_by_date_range(self,
                            query: str,
                            start_date: datetime,
                            end_date: datetime,
                            k: Optional[int] = None) -> Dict[str, Any]:
        """
        Search within a specific date range
        """
        
        k = k or self.top_k
        
        # First get semantic results
        results = self.retriever.search(query, k=k*3)
        
        # Filter by date
        filtered = []
        for result in results:
            pub_date = result.get('published_at')
            if pub_date:
                if isinstance(pub_date, str):
                    try:
                        pub_date = datetime.fromisoformat(pub_date.replace('Z', '+00:00'))
                    except:
                        continue
                
                if start_date <= pub_date <= end_date:
                    filtered.append(result)
        
        # Return top k
        filtered = filtered[:k]
        
        return {
            'query': query,
            'total_results': len(filtered),
            'results': filtered,
            'date_range': {
                'start': start_date.isoformat(),
                'end': end_date.isoformat()
            }
        }
    
    def search_by_category(self,
                          query: str,
                          category: str,
                          k: Optional[int] = None) -> Dict[str, Any]:
        """
        Search within a specific category
        """
        
        k = k or self.top_k
        
        # Get results and filter by category
        results = self.retriever.search(query, k=k*3)
        
        filtered = [r for r in results if r.get('category', '').lower() == category.lower()]
        filtered = filtered[:k]
        
        return {
            'query': query,
            'category': category,
            'total_results': len(filtered),
            'results': filtered
        }
    
    def get_similar_articles(self,
                            article_id: str,
                            k: int = 5) -> Dict[str, Any]:
        """
        Find articles similar to a given article
        """
        
        # Get the article from database
        article = self.db_manager.get_article(article_id)
        
        if not article:
            return {
                'error': f'Article {article_id} not found',
                'results': []
            }
        
        # Use article title + content as query
        query = f"{article.get('title', '')} {article.get('content', '')[:500]}"
        
        # Search for similar articles
        results = self.retriever.search(query, k=k+1)  # +1 to exclude the article itself
        
        # Filter out the original article
        results = [r for r in results if r.get('id') != article_id][:k]
        
        return {
            'article_id': article_id,
            'article_title': article.get('title'),
            'total_similar': len(results),
            'results': results
        }
    
    def refresh_index(self, limit: int = 1000):
        """Refresh the search index from database"""
        self.logger.info("Refreshing search index...")
        self.retriever.build_from_database(self.db_manager, limit=limit, recreate=True)
        self.logger.info("Index refresh complete")
    
    def get_stats(self) -> Dict:
        """Get search engine statistics"""
        retriever_stats = self.retriever.get_stats()
        
        return {
            'retriever': retriever_stats,
            'settings': {
                'top_k': self.top_k,
                'chunk_size': self.chunk_size,
                'chunk_overlap': self.chunk_overlap,
                'embedding_model': self.embedding_generator.model_name
            },
            'database_connected': self.db_manager is not None
        }
    
    def _apply_filters(self, results: List[Dict], filters: Dict) -> List[Dict]:
        """Apply filters to search results"""
        filtered = results.copy()
        
        # Filter by source
        if 'sources' in filters and filters['sources']:
            sources = filters['sources']
            filtered = [r for r in filtered if r.get('source') in sources]
        
        # Filter by category
        if 'categories' in filters and filters['categories']:
            categories = filters['categories']
            filtered = [r for r in filtered if r.get('category') in categories]
        
        # Filter by date range
        if 'start_date' in filters and filters['start_date']:
            start_date = filters['start_date']
            if isinstance(start_date, str):
                start_date = datetime.fromisoformat(start_date)
            
            filtered = [r for r in filtered if 
                       datetime.fromisoformat(r.get('published_at', '2000-01-01')) >= start_date]
        
        if 'end_date' in filters and filters['end_date']:
            end_date = filters['end_date']
            if isinstance(end_date, str):
                end_date = datetime.fromisoformat(end_date)
            
            filtered = [r for r in filtered if 
                       datetime.fromisoformat(r.get('published_at', '2100-01-01')) <= end_date]
        
        # Filter by minimum similarity
        if 'min_similarity' in filters:
            min_sim = filters['min_similarity']
            filtered = [r for r in filtered if r.get('similarity', 0) >= min_sim]
        
        return filtered
    
    def _format_results(self, results: List[Dict], return_chunks: bool) -> List[Dict]:
        """Format search results"""
        formatted = []
        
        for result in results:
            formatted_result = {
                'id': result.get('id'),
                'title': result.get('title'),
                'url': result.get('url'),
                'source': result.get('source'),
                'published_at': result.get('published_at'),
                'category': result.get('category'),
                'similarity': result.get('similarity', 0),
                'distance': result.get('distance', 0)
            }
            
            if return_chunks:
                # Return content chunks
                content = result.get('content', '') or result.get('summary', '')
                chunks = chunk_text(content, self.chunk_size, self.chunk_overlap)
                formatted_result['chunks'] = chunks[:3]  # Return first 3 chunks
            else:
                # Return full content/summary
                formatted_result['summary'] = result.get('summary', '')
                formatted_result['content_preview'] = (result.get('content', '') or '')[:300] + '...'
            
            formatted.append(formatted_result)
        
        return formatted