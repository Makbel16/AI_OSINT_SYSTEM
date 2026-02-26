import React, { useState, useEffect } from 'react';
import {
  Grid,
  Box,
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
  Tooltip
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  Clear as ClearIcon,
  Download as DownloadIcon
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useTheme } from '../context/ThemeContext';
import { newsAPI } from '../api/endpoints';
import NewsCard from '../components/Cards/NewsCard';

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

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          News Feed
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Export">
            <IconButton onClick={handleExport} disabled={articles.length === 0}>
              <DownloadIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Refresh">
            <IconButton onClick={handleRefresh} disabled={isLoading}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="outlined"
            startIcon={<FilterIcon />}
            onClick={() => setShowFilters(!showFilters)}
            color={getActiveFilterCount() > 0 ? 'primary' : 'default'}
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
      {showFilters && (
        <Paper sx={{ p: 3, mb: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Filters</Typography>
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
                label="Search"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                size="small"
              />
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Source</InputLabel>
                <Select
                  value={filters.source}
                  onChange={(e) => handleFilterChange('source', e.target.value)}
                  label="Source"
                >
                  <MenuItem value="">All Sources</MenuItem>
                  {sources?.map((source) => (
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
                  onChange={(e) => handleFilterChange('category', e.target.value)}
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
                  onChange={(e) => handleFilterChange('sentiment', e.target.value)}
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
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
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
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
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
          )}
        </Paper>
      )}

      {/* Loading indicator */}
      {isLoading && <LinearProgress sx={{ mb: 3 }} />}

      {/* Articles grid */}
      {articles.length > 0 ? (
        <>
          <Grid container spacing={3}>
            {articles.map((article) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={article.id}>
                <NewsCard article={article} />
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
          <Paper sx={{ p: 4, textAlign: 'center', bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No articles found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Try adjusting your filters or search criteria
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
    </Box>
  );
};

export default NewsFeed;