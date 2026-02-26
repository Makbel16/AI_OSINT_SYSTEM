import { useQuery, useMutation, useQueryClient } from 'react-query';
import { newsAPI } from '../api/endpoints';
import toast from 'react-hot-toast';

export const useNews = (params) => {
  return useQuery(
    ['news', params],
    () => newsAPI.getArticles(params).then(res => res.data),
    {
      keepPreviousData: true,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );
};

export const useArticle = (id) => {
  return useQuery(
    ['article', id],
    () => newsAPI.getArticle(id).then(res => res.data),
    {
      enabled: !!id,
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  );
};

export const useCollectNews = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    ({ topic, daysBack, limit }) => 
      newsAPI.collectNews(topic, daysBack, limit).then(res => res.data),
    {
      onSuccess: (data) => {
        toast.success(`Collected ${data.articles_saved} new articles about "${data.topic}"`);
        queryClient.invalidateQueries('news');
      },
      onError: (error) => {
        toast.error('Failed to collect news: ' + error.message);
      }
    }
  );
};

export const useNewsStats = (days = 7) => {
  return useQuery(
    ['newsStats', days],
    () => newsAPI.getStats(days).then(res => res.data),
    {
      staleTime: 15 * 60 * 1000, // 15 minutes
    }
  );
};

export const useSources = () => {
  return useQuery(
    'sources',
    () => newsAPI.getSources().then(res => res.data.sources),
    {
      staleTime: 30 * 60 * 1000, // 30 minutes
    }
  );
};