import apiClient from './client';

// News endpoints
export const newsAPI = {
  getArticles: (params) => apiClient.get('/api/news/', { params }),
  getArticle: (id) => apiClient.get(`/api/news/${id}`),
  collectNews: (topic, daysBack, limit) => 
    apiClient.post(`/api/news/collect?topic=${topic}&days_back=${daysBack}&limit=${limit}`),
  getSources: () => apiClient.get('/api/news/sources/list'),
  getStats: (days = 7) => apiClient.get(`/api/news/stats/overview?days=${days}`),
};

// Sentiment endpoints
export const sentimentAPI = {
  analyze: (text, model = 'vader') => 
    apiClient.post(`/api/sentiment/analyze?text=${encodeURIComponent(text)}&model=${model}`),
  analyzeBatch: (texts, model = 'vader') => 
    apiClient.post('/api/sentiment/analyze/batch', texts, { params: { model } }),
  getArticleSentiment: (articleId) => 
    apiClient.get(`/api/sentiment/article/${articleId}`),
  getStats: (days = 7) => 
    apiClient.get(`/api/sentiment/stats?days=${days}`),
  getTrend: (days = 7) => 
    apiClient.get(`/api/sentiment/trend?days=${days}`),
  getModels: () => 
    apiClient.get('/api/sentiment/models'),
  switchModel: (modelName) => 
    apiClient.post(`/api/sentiment/models/switch?model_name=${modelName}`),
  advancedAnalysis: (text) => 
    apiClient.post(`/api/sentiment/analyze/advanced?text=${encodeURIComponent(text)}`),
};

// Search endpoints
export const searchAPI = {
  semanticSearch: (params) => apiClient.get('/api/search/', { params }),
  hybridSearch: (data) => apiClient.post('/api/search/hybrid', data),
  similarArticles: (articleId, limit = 5) => 
    apiClient.get(`/api/search/similar/${articleId}?limit=${limit}`),
  searchByDate: (params) => apiClient.get('/api/search/by-date', { params }),
  searchByCategory: (params) => apiClient.get('/api/search/by-category', { params }),
  searchWithContext: (data) => apiClient.post('/api/search/with-context', data),
  generateAnswer: (data) => apiClient.post('/api/search/generate-answer', data),
  refreshIndex: (limit = 1000) => 
    apiClient.post(`/api/search/index/refresh?limit=${limit}`),
  getStats: () => apiClient.get('/api/search/stats'),
};

// Health check
export const healthAPI = {
  check: () => apiClient.get('/health'),
};