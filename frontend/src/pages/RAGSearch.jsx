import React, { useState, useEffect } from 'react';
import {
  Grid,
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Chip,
  Button,
  LinearProgress,
  Alert,
  Snackbar,
  Divider,
  IconButton,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  TextField,
  FormControlLabel,
  Switch,
  Slider
} from '@mui/material';
import {
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  ContentCopy as CopyIcon,
  Article as ArticleIcon,
  TrendingUp as TrendingUpIcon,
  History as HistoryIcon,
  Tune as TuneIcon,
  SmartToy as AIIcon
} from '@mui/icons-material';
import { useQuery, useMutation } from 'react-query';
import { useTheme } from '../context/ThemeContext';
import { searchAPI } from '../api/endpoints';
import SearchBar from '../components/Search/SearchBar';
import FilterPanel from '../components/Search/FilterPanel';
import NewsCard from '../components/Cards/NewsCard';

const RAGSearch = () => {
  const { darkMode } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedResult, setSelectedResult] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchMode, setSearchMode] = useState('semantic'); // semantic, hybrid, contextual
  const [filters, setFilters] = useState({
    sources: [],
    categories: [],
    dateRange: 'all',
    minSimilarity: 0.5,
    limit: 10
  });
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const [suggestions, setSuggestions] = useState([
    'Latest AI developments',
    'Climate change news',
    'Stock market trends',
    'Technology innovations',
    'Global politics'
  ]);

  // Search mutation
  const searchMutation = useMutation(
    (data) => {
      if (searchMode === 'hybrid') {
        return searchAPI.hybridSearch({
          q: data.query,
          limit: data.limit,
          semantic_weight: 0.7,
          keyword_weight: 0.3
        }).then(res => res.data);
      } else if (searchMode === 'contextual') {
        return searchAPI.searchWithContext({ q: data.query }).then(res => res.data);
      } else {
        return searchAPI.semanticSearch({ 
          q: data.query, 
          limit: data.limit,
          ...data.filters 
        }).then(res => res.data);
      }
    },
    {
      onSuccess: (data) => {
        setResults(data.results || []);
        // Add to recent searches
        if (query && !recentSearches.includes(query)) {
          setRecentSearches(prev => [query, ...prev].slice(0, 5));
        }
      },
      onError: (error) => {
        setError('Search failed: ' + error.message);
      }
    }
  );

  // Generate answer mutation
  const answerMutation = useMutation(
    (data) => searchAPI.generateAnswer({ q: data.query, use_openai: data.useOpenAI }),
    {
      onSuccess: (data) => {
        setSelectedResult(data);
      }
    }
  );

  const handleSearch = (searchQuery, searchFilters) => {
    setQuery(searchQuery);
    searchMutation.mutate({ 
      query: searchQuery, 
      filters: searchFilters,
      limit: filters.limit 
    });
  };

  const handleAdvancedSearch = (searchQuery, advancedFilters) => {
    setFilters(advancedFilters);
    handleSearch(searchQuery, advancedFilters);
  };

  const handleGenerateAnswer = (useOpenAI = false) => {
    if (!query) return;
    answerMutation.mutate({ query, useOpenAI });
  };

  const handleCopyContext = () => {
    if (selectedResult?.context) {
      navigator.clipboard.writeText(selectedResult.context);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters({
      sources: [],
      categories: [],
      dateRange: 'all',
      minSimilarity: 0.5,
      limit: 10
    });
  };

  const getSimilarityColor = (score) => {
    if (score >= 0.8) return '#4caf50';
    if (score >= 0.6) return '#ff9800';
    return '#f44336';
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header */}
      <Typography variant="h4" component="h1" gutterBottom>
        RAG Semantic Search
      </Typography>

      {/* Search Mode Selector */}
      <Paper sx={{ p: 2, mb: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <FormControlLabel
              control={
                <Switch
                  checked={searchMode === 'hybrid'}
                  onChange={(e) => setSearchMode(e.target.checked ? 'hybrid' : 'semantic')}
                />
              }
              label="Hybrid Search Mode"
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControlLabel
              control={
                <Switch
                  checked={searchMode === 'contextual'}
                  onChange={(e) => setSearchMode(e.target.checked ? 'contextual' : 'semantic')}
                />
              }
              label="Contextual Mode"
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="caption" color="text.secondary">
              Current Mode: {searchMode.charAt(0).toUpperCase() + searchMode.slice(1)} Search
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Search Bar */}
      <SearchBar
        onSearch={handleSearch}
        onAdvancedSearch={handleAdvancedSearch}
        suggestions={suggestions}
        recentSearches={recentSearches}
        showFilters={showFilters}
        isLoading={searchMutation.isLoading}
      />

      {/* Filters Toggle */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2, mb: 3 }}>
        <Button
          startIcon={<TuneIcon />}
          onClick={() => setShowFilters(!showFilters)}
          variant="outlined"
          size="small"
        >
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </Button>
      </Box>

      {/* Filters Panel */}
      {showFilters && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={4}>
            <FilterPanel
              filters={filters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
            />
          </Grid>
        </Grid>
      )}

      {/* Results Section */}
      <Grid container spacing={3}>
        {/* Search Results */}
        <Grid item xs={12} md={searchMode === 'contextual' && selectedResult ? 6 : 12}>
          <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Search Results
                {searchMutation.data && (
                  <Chip 
                    label={`${searchMutation.data.total_results || results.length} found`}
                    size="small"
                    sx={{ ml: 2 }}
                  />
                )}
              </Typography>
              
              {query && (
                <Button
                  variant="contained"
                  startIcon={<AIIcon />}
                  onClick={() => handleGenerateAnswer(false)}
                  disabled={answerMutation.isLoading}
                  size="small"
                >
                  Generate Answer
                </Button>
              )}
            </Box>

            {searchMutation.isLoading && <LinearProgress sx={{ mb: 2 }} />}

            {results.length > 0 ? (
              <Grid container spacing={2}>
                {results.map((result, index) => (
                  <Grid item xs={12} key={index}>
                    <Card 
                      sx={{ 
                        cursor: 'pointer',
                        bgcolor: darkMode ? '#2d2d2d' : '#f5f5f5',
                        '&:hover': {
                          boxShadow: 6
                        }
                      }}
                      onClick={() => setSelectedResult(result)}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                            {result.title}
                          </Typography>
                          <Chip
                            label={`${(result.similarity * 100).toFixed(0)}% match`}
                            size="small"
                            sx={{
                              bgcolor: getSimilarityColor(result.similarity),
                              color: '#fff'
                            }}
                          />
                        </Box>
                        
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          {result.summary || result.content_preview}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          <Chip 
                            label={result.source} 
                            size="small" 
                            variant="outlined"
                          />
                          {result.category && (
                            <Chip 
                              label={result.category} 
                              size="small" 
                              variant="outlined"
                            />
                          )}
                          {result.published_at && (
                            <Chip 
                              label={new Date(result.published_at).toLocaleDateString()} 
                              size="small" 
                              variant="outlined"
                            />
                          )}
                        </Box>
                        
                        {result.sentiment && (
                          <Box sx={{ mt: 1 }}>
                            <Chip
                              label={`Sentiment: ${result.sentiment.class}`}
                              size="small"
                              sx={{
                                bgcolor: result.sentiment.class === 'positive' ? '#4caf50' :
                                        result.sentiment.class === 'negative' ? '#f44336' : '#ff9800',
                                color: '#fff'
                              }}
                            />
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              !searchMutation.isLoading && query && (
                <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                  No results found for "{query}"
                </Typography>
              )
            )}

            {!query && !searchMutation.isLoading && (
              <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                Enter a search query to begin
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Context/Answer Panel */}
        {searchMode === 'contextual' && selectedResult && (
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  {answerMutation.data ? 'Generated Answer' : 'Context Preview'}
                </Typography>
                <Tooltip title="Copy to clipboard">
                  <IconButton onClick={handleCopyContext} size="small">
                    <CopyIcon />
                  </IconButton>
                </Tooltip>
              </Box>

              {answerMutation.isLoading && <LinearProgress sx={{ mb: 2 }} />}

              {answerMutation.data ? (
                <>
                  <Paper sx={{ p: 2, bgcolor: darkMode ? '#333' : '#f5f5f5', mb: 2 }}>
                    <Typography variant="body1">
                      {answerMutation.data.answer}
                    </Typography>
                  </Paper>
                  
                  <Typography variant="subtitle2" gutterBottom>
                    Sources:
                  </Typography>
                  {answerMutation.data.sources?.map((source, index) => (
                    <Chip
                      key={index}
                      label={source.title}
                      size="small"
                      sx={{ mr: 1, mb: 1 }}
                    />
                  ))}
                </>
              ) : (
                <>
                  <Paper sx={{ 
                    p: 2, 
                    bgcolor: darkMode ? '#333' : '#f5f5f5',
                    maxHeight: 400,
                    overflow: 'auto',
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap'
                  }}>
                    {selectedResult.content || selectedResult.summary || 'No context available'}
                  </Paper>
                  
                  <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                    <Button
                      variant="contained"
                      startIcon={<AIIcon />}
                      onClick={() => handleGenerateAnswer(true)}
                      disabled={answerMutation.isLoading}
                      fullWidth
                    >
                      Generate with OpenAI
                    </Button>
                  </Box>
                </>
              )}
            </Paper>
          </Grid>
        )}
      </Grid>

      {/* Similarity Score Info */}
      {results.length > 0 && (
        <Paper sx={{ p: 2, mt: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
          <Typography variant="subtitle2" gutterBottom>
            Similarity Score Legend
          </Typography>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 16, height: 16, bgcolor: '#4caf50', borderRadius: '50%' }} />
              <Typography variant="caption">High (80-100%)</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 16, height: 16, bgcolor: '#ff9800', borderRadius: '50%' }} />
              <Typography variant="caption">Medium (60-79%)</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 16, height: 16, bgcolor: '#f44336', borderRadius: '50%' }} />
              <Typography variant="caption">Low (Below 60%)</Typography>
            </Box>
          </Box>
        </Paper>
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

export default RAGSearch;