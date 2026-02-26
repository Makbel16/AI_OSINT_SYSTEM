import { useQuery, useMutation, useQueryClient } from 'react-query';
import { searchAPI } from '../api/endpoints';
import toast from 'react-hot-toast';

export const useSemanticSearch = (query, params) => {
  return useQuery(
    ['semanticSearch', query, params],
    () => searchAPI.semanticSearch({ q: query, ...params }).then(res => res.data),
    {
      enabled: !!query && query.length > 2,
      staleTime: 0, // Always fetch fresh results
    }
  );
};

export const useHybridSearch = () => {
  return useMutation(
    (data) => searchAPI.hybridSearch(data).then(res => res.data)
  );
};

export const useSimilarArticles = (articleId, limit = 5) => {
  return useQuery(
    ['similarArticles', articleId, limit],
    () => searchAPI.similarArticles(articleId, limit).then(res => res.data),
    {
      enabled: !!articleId,
      staleTime: 10 * 60 * 1000,
    }
  );
};

export const useSearchWithContext = () => {
  return useMutation(
    (data) => searchAPI.searchWithContext(data).then(res => res.data)
  );
};

export const useGenerateAnswer = () => {
  return useMutation(
    (data) => searchAPI.generateAnswer(data).then(res => res.data)
  );
};

export const useRefreshIndex = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    (limit = 1000) => searchAPI.refreshIndex(limit).then(res => res.data),
    {
      onSuccess: (data) => {
        toast.success('Search index refresh started');
        queryClient.invalidateQueries('searchStats');
      },
      onError: (error) => {
        toast.error('Failed to refresh index: ' + error.message);
      }
    }
  );
};

export const useSearchStats = () => {
  return useQuery(
    'searchStats',
    () => searchAPI.getStats().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000,
    }
  );
};