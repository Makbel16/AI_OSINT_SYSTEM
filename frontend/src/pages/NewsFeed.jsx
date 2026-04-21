import React, { useState, useEffect } from 'react';
import {
  Grid,
  Box,
  Container,
  Typography,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Chip,
  Stack,
  LinearProgress,
  Alert,
  Snackbar,
  Paper,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Collapse,
  Divider
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  Clear as ClearIcon,
  Download as DownloadIcon
} from '@mui/icons-material';
import { useQuery, useMutation } from 'react-query';
import { useTheme } from '../context/ThemeContext';
import { newsAPI } from '../api/endpoints';
import { useArticleSentiment } from '../hooks/useSentiment';
import NewsCard from '../components/Cards/NewsCard';
import { useCollectNews } from '../hooks/useNews';
import toast from 'react-hot-toast';

const NewsFeed = () => {
  const { darkMode } = useTheme();
  const [articles, setArticles] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    source: '',
    category: '',
    sentiment: '',
    search: '',
    sortBy: 'date_desc'
  });
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState(null);
  const [selectedArticleId, setSelectedArticleId] = useState(null);
  const [showCollectDialog, setShowCollectDialog] = useState(false);
  const [collectTopic, setCollectTopic] = useState('');
  const [collectDaysBack, setCollectDaysBack] = useState(1);
  const [collectLimit, setCollectLimit] = useState(50);
  const [hasAutoRefetched, setHasAutoRefetched] = useState(false);

  const collectNewsMutation = useMutation(
    ({ topic, daysBack, limit }) => {
      console.log('Collecting news with params:', { topic, daysBack, limit });
      return newsAPI.collectNews(topic, daysBack, limit).then(res => {
        console.log('Collection response:', res.data || res);
        return res.data || res;
      });
    },
    {
      onSuccess: (data) => {
        const saved = data.articles_saved || data.articles_collected || 0;
        const originalTopic = data.topic || collectTopic;
        const usedTopic =
          data.corrected_topic || data.normalized_topic || originalTopic;

        if (
          data.corrected_topic &&
          data.corrected_topic.toLowerCase() !== (originalTopic || '').toLowerCase()
        ) {
          toast.success(
            `Did you mean "${data.corrected_topic}"? Collected ${saved} articles related to that topic.`
          );
        } else {
          toast.success(`Collected ${saved} articles about "${usedTopic}"`);
        }
        console.log('Collection successful:', data);
        setShowCollectDialog(false);
        setCollectTopic('');
        refetch(); // Refresh the articles list
      },
      onError: (error) => {
        console.error('Collection error:', error);
        toast.error('Failed to collect news: ' + (error.response?.data?.detail || error.message));
      }
    }
  );

  // Paginated view: 12 articles per page
  const limit = 12;

  const { data, isLoading, refetch } = useQuery(
    ['news', page, filters],
    () => newsAPI.getArticles({
      limit,
      offset: (page - 1) * limit,
      source: filters.source || undefined,
      category: filters.category || undefined,
      sentiment: filters.sentiment || undefined,
      search: filters.search || undefined,
      sort: filters.sortBy
    }).then(res => res.data),
    {
      onSuccess: (data) => {
        setArticles(data.articles || []);
        setTotalPages(Math.ceil(data.total / limit) || 1);
      },
      onError: (err) => setError('Failed to load news articles')
    }
  );

  // If we mounted and got no articles (but request succeeded), trigger one automatic refetch.
  useEffect(() => {
    if (!isLoading && !hasAutoRefetched && (articles.length === 0)) {
      setHasAutoRefetched(true);
      refetch();
    }
  }, [isLoading, articles.length, hasAutoRefetched, refetch]);

  const { data: sources } = useQuery(
    'sources',
    () => newsAPI.getSources().then(res => res.data),
    {
      staleTime: 5 * 60 * 1000
    }
  );

  const handlePageChange = (event, value) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      source: '',
      category: '',
      sentiment: '',
      search: '',
      sortBy: 'date_desc'
    });
    setPage(1);
  };

  const handleRefresh = () => {
    refetch();
  };

  const handleExport = () => {
    // Export articles as CSV
    const csv = articles.map(article => ({
      title: article.title,
      source: article.source,
      published: article.published_at,
      sentiment: article.sentiment?.class,
      url: article.url
    }));
    
    console.log('Export CSV:', csv);
  };

  const getActiveFilterCount = () => {
    return Object.values(filters).filter(v => v && v !== '' && v !== 'date_desc').length;
  };

  const handleAnalyzeArticle = (articleId) => {
    setSelectedArticleId(articleId);
  };

  const handleViewDetails = (articleId) => {
    setSelectedArticleId(articleId);
  };

  const handleCloseDialog = () => {
    setSelectedArticleId(null);
  };

  const {
    data: selectedArticle,
    isLoading: isArticleLoading,
    error: articleError
  } = useArticleSentiment(selectedArticleId);

  return (
    <Box
      sx={{
        flexGrow: 1,
        py: 3,
        bgcolor: darkMode ? '#111827' : '#f5f7fb',
      }}
    >
      <Container maxWidth="xl">
        {/* Header */}
        <Box
          sx={{
            mb: 3,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="h4" component="h1">
              News Feed
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Browse collected OSINT news, filter by source, sentiment and more.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              color="primary"
              onClick={() => setShowCollectDialog(true)}
              disabled={collectNewsMutation.isLoading}
            >
              {collectNewsMutation.isLoading ? 'Collecting...' : 'Collect News'}
            </Button>
            <Tooltip title="Export visible articles as CSV (console)">
              <span>
                <IconButton
                  onClick={handleExport}
                  disabled={articles.length === 0}
                >
                  <DownloadIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Refresh articles">
              <span>
                <IconButton onClick={handleRefresh} disabled={isLoading}>
                  <RefreshIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Button
              variant={showFilters ? 'contained' : 'outlined'}
              startIcon={<FilterIcon />}
              onClick={() => setShowFilters(!showFilters)}
              color={getActiveFilterCount() > 0 ? 'primary' : 'inherit'}
            >
              Filters
              {getActiveFilterCount() > 0 && (
                <Chip
                  label={getActiveFilterCount()}
                  size="small"
                  color="primary"
                  sx={{ ml: 1 }}
                />
              )}
            </Button>
          </Box>
        </Box>

        {/* Filters */}
        <Collapse in={showFilters}>
          <Paper
            sx={{
              p: 3,
              mb: 3,
              bgcolor: darkMode ? '#1f2937' : '#ffffff',
              borderRadius: 2,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 2,
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Box>
                <Typography variant="h6">Filters</Typography>
                <Typography variant="caption" color="text.secondary">
                  Filters apply automatically when you change the fields.
                </Typography>
              </Box>
              <Button
                startIcon={<ClearIcon />}
                onClick={handleClearFilters}
                size="small"
              >
                Clear All
              </Button>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  label="Search in title/content"
                  value={filters.search}
                  onChange={(e) =>
                    handleFilterChange('search', e.target.value)
                  }
                  size="small"
                />
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Source</InputLabel>
                  <Select
                    value={filters.source}
                    onChange={(e) =>
                      handleFilterChange('source', e.target.value)
                    }
                    label="Source"
                  >
                    <MenuItem value="">All Sources</MenuItem>
                    {sources?.sources?.map((source) => (
                      <MenuItem key={source.source} value={source.source}>
                        {source.source} ({source.count})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={filters.category}
                    onChange={(e) =>
                      handleFilterChange('category', e.target.value)
                    }
                    label="Category"
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    <MenuItem value="technology">Technology</MenuItem>
                    <MenuItem value="business">Business</MenuItem>
                    <MenuItem value="politics">Politics</MenuItem>
                    <MenuItem value="health">Health</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Sentiment</InputLabel>
                  <Select
                    value={filters.sentiment}
                    onChange={(e) =>
                      handleFilterChange('sentiment', e.target.value)
                    }
                    label="Sentiment"
                  >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="positive">Positive</MenuItem>
                    <MenuItem value="neutral">Neutral</MenuItem>
                    <MenuItem value="negative">Negative</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Sort By</InputLabel>
                  <Select
                    value={filters.sortBy}
                    onChange={(e) =>
                      handleFilterChange('sortBy', e.target.value)
                    }
                    label="Sort By"
                  >
                    <MenuItem value="date_desc">Newest First</MenuItem>
                    <MenuItem value="date_asc">Oldest First</MenuItem>
                    <MenuItem value="relevance">Relevance</MenuItem>
                    <MenuItem value="sentiment">Sentiment</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {/* Active filters chips */}
            {getActiveFilterCount() > 0 && (
              <>
                <Divider sx={{ my: 2 }} />
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {filters.source && (
                    <Chip
                      label={`Source: ${filters.source}`}
                      onDelete={() => handleFilterChange('source', '')}
                      size="small"
                    />
                  )}
                  {filters.category && (
                    <Chip
                      label={`Category: ${filters.category}`}
                      onDelete={() => handleFilterChange('category', '')}
                      size="small"
                    />
                  )}
                  {filters.sentiment && (
                    <Chip
                      label={`Sentiment: ${filters.sentiment}`}
                      onDelete={() => handleFilterChange('sentiment', '')}
                      size="small"
                    />
                  )}
                  {filters.search && (
                    <Chip
                      label={`Search: ${filters.search}`}
                      onDelete={() => handleFilterChange('search', '')}
                      size="small"
                    />
                  )}
                </Stack>
              </>
            )}
          </Paper>
        </Collapse>

        {/* Loading indicator */}
        {isLoading && <LinearProgress sx={{ mb: 3 }} />}

        {/* Articles grid */}
        {articles.length > 0 ? (
          <>
            <Grid container spacing={3} justifyContent="center">
              {articles.map((article) => (
                <Grid item xs={12} sm={12} md={6} lg={4} key={article.id}>
                  <NewsCard
                    article={article}
                    onAnalyze={handleAnalyzeArticle}
                    onViewDetails={handleViewDetails}
                  />
                </Grid>
              ))}
            </Grid>

            {/* Pagination */}
            {totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                <Pagination
                  count={totalPages}
                  page={page}
                  onChange={handlePageChange}
                  color="primary"
                  size="large"
                />
              </Box>
            )}
          </>
        ) : (
          !isLoading && (
            <Paper
              sx={{
                p: 4,
                textAlign: 'center',
                bgcolor: darkMode ? '#1f2937' : '#ffffff',
                borderRadius: 2,
              }}
            >
              <Typography
                variant="h6"
                color="text.secondary"
                gutterBottom
              >
                No articles found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try adjusting your filters or search criteria.
              </Typography>
            </Paper>
          )
        )}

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

      {/* Collect News Dialog */}
      <Dialog
        open={showCollectDialog}
        onClose={() => !collectNewsMutation.isLoading && setShowCollectDialog(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Collect News Articles</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Collect news articles from various sources and save them to the database.
            These articles will be available for search and sentiment analysis.
          </Typography>
          
          {collectNewsMutation.isLoading && (
            <Alert severity="info" sx={{ mt: 2, mb: 2 }}>
              <Typography variant="body2" gutterBottom>
                <strong>Collection in progress...</strong>
              </Typography>
              <Typography variant="caption">
                This may take 1-2 minutes depending on the number of articles. Please wait...
              </Typography>
              <LinearProgress sx={{ mt: 1 }} />
            </Alert>
          )}
          
          <Box sx={{ mt: 3 }}>
            <TextField
              fullWidth
              label="Topic / Search Query"
              placeholder="e.g., Artificial Intelligence, Climate Change, Technology"
              value={collectTopic}
              onChange={(e) => setCollectTopic(e.target.value)}
              sx={{ mb: 2 }}
              helperText="Enter a topic or keyword to search for news articles"
              required
              disabled={collectNewsMutation.isLoading}
            />
            
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Days Back"
                  value={collectDaysBack}
                  onChange={(e) => setCollectDaysBack(Math.max(1, Math.min(7, parseInt(e.target.value) || 1)))}
                  inputProps={{ min: 1, max: 7 }}
                  helperText="How many days back to search (1-7)"
                  disabled={collectNewsMutation.isLoading}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Article Limit"
                  value={collectLimit}
                  onChange={(e) => setCollectLimit(Math.max(1, Math.min(200, parseInt(e.target.value) || 50)))}
                  inputProps={{ min: 1, max: 200 }}
                  helperText="Max articles to collect (1-200)"
                  disabled={collectNewsMutation.isLoading}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowCollectDialog(false)}
            disabled={collectNewsMutation.isLoading}
          >
            {collectNewsMutation.isLoading ? 'Processing...' : 'Cancel'}
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              if (!collectTopic.trim()) {
                toast.error('Please enter a topic');
                return;
              }
              collectNewsMutation.mutate({
                topic: collectTopic.trim(),
                daysBack: collectDaysBack,
                limit: collectLimit
              });
            }}
            disabled={!collectTopic.trim() || collectNewsMutation.isLoading}
          >
            {collectNewsMutation.isLoading ? 'Collecting...' : 'Start Collection'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Article sentiment dialog */}
      <Dialog
        open={!!selectedArticleId}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Article Sentiment Analysis</DialogTitle>
        <DialogContent dividers>
          {isArticleLoading && <LinearProgress sx={{ mb: 2 }} />}

          {articleError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Failed to load article sentiment.
            </Alert>
          )}

          {selectedArticle && (
            <Box>
              <Typography variant="h6" gutterBottom>
                {selectedArticle.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Source: {selectedArticle.source} | Published:{' '}
                {selectedArticle.published_at
                  ? new Date(selectedArticle.published_at).toLocaleString()
                  : 'Unknown'}
              </Typography>

              {selectedArticle.sentiment && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Sentiment: {selectedArticle.sentiment.class?.toUpperCase()}
                  </Typography>
                  <Typography variant="body2">
                    Polarity: {selectedArticle.sentiment.polarity?.toFixed(3)} |{' '}
                    Confidence:{' '}
                    {(selectedArticle.sentiment.confidence * 100).toFixed(1)}%
                  </Typography>
                </Box>
              )}

              {selectedArticle.content && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Article Content (preview)
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {selectedArticle.content}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Close</Button>
        </DialogActions>
      </Dialog>
      </Container>
    </Box>
  );
};

export default NewsFeed;