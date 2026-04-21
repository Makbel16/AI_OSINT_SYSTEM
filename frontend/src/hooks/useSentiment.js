import { useQuery, useMutation, useQueryClient } from 'react-query';
import { sentimentAPI } from '../api/endpoints';
import toast from 'react-hot-toast';

export const useSentimentAnalysis = () => {
  return useMutation(
    ({ text, model }) => 
      sentimentAPI.analyze(text, model).then(res => res.data)
  );
};

export const useBatchSentiment = () => {
  return useMutation(
    ({ texts, model }) => 
      sentimentAPI.analyzeBatch(texts, model).then(res => res.data)
  );
};

export const useArticleSentiment = (articleId) => {
  return useQuery(
    ['articleSentiment', articleId],
    () => sentimentAPI.getArticleSentiment(articleId).then(res => res.data),
    {
      enabled: !!articleId,
      staleTime: 5 * 60 * 1000,
    }
  );
};

export const useSentimentStats = (days = 7) => {
  return useQuery(
    ['sentimentStats', days],
    () => sentimentAPI.getStats(days).then(res => res.data),
    {
      staleTime: 10 * 60 * 1000,
    }
  );
};

export const useSentimentTrend = (days = 7) => {
  return useQuery(
    ['sentimentTrend', days],
    () => sentimentAPI.getTrend(days).then(res => res.data),
    {
      staleTime: 10 * 60 * 1000,
    }
  );
};

export const useSentimentModels = () => {
  return useQuery(
    'sentimentModels',
    () => sentimentAPI.getModels().then(res => res.data),
    {
      staleTime: 60 * 60 * 1000, // 1 hour
    }
  );
};

export const useSwitchModel = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    (modelName) => sentimentAPI.switchModel(modelName).then(res => res.data),
    {
      onSuccess: (data) => {
        toast.success(`Switched to ${data.active_model} model`);
        queryClient.invalidateQueries('sentimentModels');
      },
      onError: (error) => {
        toast.error('Failed to switch model: ' + error.message);
      }
    }
  );
};

export const useAdvancedAnalysis = () => {
  return useMutation(
    (text) => sentimentAPI.advancedAnalysis(text).then(res => res.data)
  );
};