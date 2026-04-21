import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  IconButton,
  Button,
  Chip,
  LinearProgress,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Article as ArticleIcon,
  Source as SourceIcon,
  SentimentSatisfied as SentimentIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useTheme } from '../context/ThemeContext';
import { newsAPI, sentimentAPI } from '../api/endpoints';
import NewsCard from '../components/Cards/NewsCard';
import SentimentChart from '../components/Charts/SentimentChart';
import TrendGraph from '../components/Charts/TrendGraph';

const Dashboard = () => {
  const { darkMode } = useTheme();
  const [stats, setStats] = useState(null);
  const [recentArticles, setRecentArticles] = useState([]);
  const [sentimentTrend, setSentimentTrend] = useState([]);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [hasAutoRefetched, setHasAutoRefetched] = useState(false);

  // Fetch dashboard data
  const { data: newsData, isLoading: newsLoading, refetch: refetchNews } = useQuery(
    'dashboardNews',
    // Load more recent articles so more are visible on the dashboard
    () => newsAPI.getArticles({ limit: 24 }).then(res => res.data),
    {
      onSuccess: (data) => setRecentArticles(data.articles || []),
      onError: (err) => setError('Failed to load news articles')
    }
  );

  const { data: statsData, isLoading: statsLoading, refetch: refetchStats } = useQuery(
    'dashboardStats',
    () => newsAPI.getStats(7).then(res => res.data),
    {
      onSuccess: (data) => setStats(data),
      onError: (err) => setError('Failed to load statistics')
    }
  );

  const { data: trendData, isLoading: trendLoading, refetch: refetchTrend } = useQuery(
    'dashboardTrend',
    () => sentimentAPI.getTrend(7).then(res => res.data),
    {
      onSuccess: (data) => setSentimentTrend(data.trend || []),
      onError: (err) => setError('Failed to load sentiment trend')
    }
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchNews(), refetchStats(), refetchTrend()]);
    setRefreshing(false);
  };

  // If the dashboard mounts and data came back empty, trigger one automatic refresh.
  useEffect(() => {
    if (
      !newsLoading &&
      !statsLoading &&
      !trendLoading &&
      !hasAutoRefetched &&
      ((recentArticles.length === 0) || !stats || (sentimentTrend.length === 0))
    ) {
      setHasAutoRefetched(true);
      handleRefresh();
    }
  }, [
    newsLoading,
    statsLoading,
    trendLoading,
    hasAutoRefetched,
    recentArticles.length,
    stats,
    sentimentTrend.length,
  ]);

  const handleViewDetails = (articleId) => {
    // Navigate to article details
    console.log('View article:', articleId);
  };

  const handleAnalyze = (articleId) => {
    // Trigger sentiment analysis
    console.log('Analyze article:', articleId);
  };

  const StatCard = ({ title, value, icon, color, subtitle }) => (
    <Card sx={{ height: '100%', bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="subtitle2" color="text.secondary">
            {title}
          </Typography>
          <Box sx={{ 
            p: 1, 
            borderRadius: '50%', 
            bgcolor: `${color}20`,
            color: color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {icon}
          </Box>
        </Box>
        <Typography variant="h4" component="div" sx={{ fontWeight: 'bold', mb: 1 }}>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  if (newsLoading || statsLoading || trendLoading) {
    return (
      <Box sx={{ width: '100%', mt: 4 }}>
        <LinearProgress />
        <Typography align="center" sx={{ mt: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Dashboard
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          Refresh
        </Button>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Articles"
            value={stats?.total_articles || 0}
            icon={<ArticleIcon />}
            color="#1976d2"
            subtitle="+12% from last week"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Sources"
            value={stats?.sources?.length || 0}
            icon={<SourceIcon />}
            color="#4caf50"
            subtitle="24 sources monitored"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg Sentiment"
            value={stats?.sentiment_distribution?.avg_polarity?.toFixed(2) || '0.00'}
            icon={<SentimentIcon />}
            color="#ff9800"
            subtitle="Overall sentiment score"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Today's Articles"
            value={stats?.today_count || 0}
            icon={<TrendingUpIcon />}
            color="#f44336"
            subtitle="Collected today"
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
            <Typography variant="h6" gutterBottom>
              Sentiment Distribution
            </Typography>
            {stats?.sentiment_distribution && (
              <SentimentChart
                data={stats.sentiment_distribution}
                type="pie"
              />
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
            <Typography variant="h6" gutterBottom>
              Sentiment Trend (7 Days)
            </Typography>
            <TrendGraph
              data={sentimentTrend}
              type="line"
              lines={[
                { key: 'polarity', name: 'Polarity', color: '#1976d2' },
                { key: 'positive_count', name: 'Positive', color: '#4caf50' },
                { key: 'negative_count', name: 'Negative', color: '#f44336' }
              ]}
              height={300}
            />
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Articles */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            Recent Articles
          </Typography>
          <Chip 
            label={`${recentArticles.length} articles`}
            size="small"
            color="primary"
          />
        </Box>
        
        <Grid container spacing={3}>
          {recentArticles.map((article) => (
            <Grid item xs={12} sm={6} md={4} key={article.id}>
              <NewsCard
                article={article}
                onViewDetails={handleViewDetails}
                onAnalyze={handleAnalyze}
              />
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Error Snackbar */}
      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError(null)}
      >
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Dashboard;