import React, { useState, useEffect } from 'react';
import {
  Paper,
  InputBase,
  IconButton,
  Box,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Slider,
  Typography,
  Button,
  Collapse,
  Tooltip
} from '@mui/material';
import {
  Search as SearchIcon,
  Tune as TuneIcon,
  Close as CloseIcon,
  History as HistoryIcon,
  TrendingUp as TrendingUpIcon
} from '@mui/icons-material';
import { useTheme } from '../../context/ThemeContext';

const SearchBar = ({ 
  onSearch, 
  onAdvancedSearch,
  suggestions = [],
  recentSearches = [],
  showFilters = false,
  isLoading = false
}) => {
  const { darkMode } = useTheme();
  const [query, setQuery] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filters, setFilters] = useState({
    sources: [],
    categories: [],
    dateRange: 'all',
    minSimilarity: 0.5,
    limit: 10
  });

  const dateRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'year', label: 'This Year' },
    { value: 'custom', label: 'Custom Range' }
  ];

  const sourceOptions = [
    'NewsAPI',
    'BBC',
    'CNN',
    'Reuters',
    'TechCrunch',
    'The Verge'
  ];

  const categoryOptions = [
    'Technology',
    'Business',
    'Politics',
    'Health',
    'Science',
    'Sports',
    'Entertainment'
  ];

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length > 2) {
        setShowSuggestions(true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query, filters);
      setShowSuggestions(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleClear = () => {
    setQuery('');
    setShowSuggestions(false);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    handleSearch();
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleAdvancedSearch = () => {
    if (onAdvancedSearch) {
      onAdvancedSearch(query, filters);
    } else {
      handleSearch();
    }
    setShowAdvanced(false);
  };

  return (
    <Box sx={{ width: '100%', position: 'relative' }}>
      <Paper
        elevation={3}
        sx={{
          p: '2px 4px',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          bgcolor: darkMode ? '#333' : '#fff',
          border: darkMode ? '1px solid #444' : 'none'
        }}
      >
        <IconButton sx={{ p: '10px' }} aria-label="search" onClick={handleSearch} disabled={isLoading}>
          <SearchIcon />
        </IconButton>
        
        <InputBase
          sx={{ ml: 1, flex: 1 }}
          placeholder="Search articles... (e.g., 'What's the latest in AI?')"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          onFocus={() => query.length > 2 && setShowSuggestions(true)}
          disabled={isLoading}
        />
        
        {query && (
          <IconButton sx={{ p: '10px' }} onClick={handleClear}>
            <CloseIcon />
          </IconButton>
        )}
        
        <Tooltip title="Advanced Filters">
          <IconButton 
            sx={{ p: '10px' }} 
            onClick={() => setShowAdvanced(!showAdvanced)}
            color={showAdvanced ? 'primary' : 'default'}
          >
            <TuneIcon />
          </IconButton>
        </Tooltip>
      </Paper>

      {/* Suggestions dropdown */}
      <Collapse in={showSuggestions && suggestions.length > 0}>
        <Paper
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1000,
            mt: 1,
            p: 2,
            maxHeight: 300,
            overflow: 'auto',
            bgcolor: darkMode ? '#333' : '#fff'
          }}
        >
          <Typography variant="subtitle2" gutterBottom color="text.secondary">
            Suggestions
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {suggestions.map((suggestion, index) => (
              <Chip
                key={index}
                label={suggestion}
                onClick={() => handleSuggestionClick(suggestion)}
                icon={<TrendingUpIcon />}
                clickable
              />
            ))}
          </Box>

          {recentSearches.length > 0 && (
            <>
              <Typography variant="subtitle2" gutterBottom color="text.secondary" sx={{ mt: 2 }}>
                Recent Searches
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {recentSearches.map((search, index) => (
                  <Chip
                    key={index}
                    label={search}
                    onClick={() => handleSuggestionClick(search)}
                    icon={<HistoryIcon />}
                    variant="outlined"
                    clickable
                  />
                ))}
              </Box>
            </>
          )}
        </Paper>
      </Collapse>

      {/* Advanced filters */}
      <Collapse in={showAdvanced}>
        <Paper
          sx={{
            mt: 2,
            p: 3,
            bgcolor: darkMode ? '#333' : '#f5f5f5'
          }}
        >
          <Typography variant="h6" gutterBottom>
            Advanced Search Filters
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 3 }}>
            {/* Sources filter */}
            <FormControl fullWidth>
              <InputLabel>Sources</InputLabel>
              <Select
                multiple
                value={filters.sources}
                onChange={(e) => handleFilterChange('sources', e.target.value)}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => (
                      <Chip key={value} label={value} size="small" />
                    ))}
                  </Box>
                )}
              >
                {sourceOptions.map((source) => (
                  <MenuItem key={source} value={source}>
                    {source}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Categories filter */}
            <FormControl fullWidth>
              <InputLabel>Categories</InputLabel>
              <Select
                multiple
                value={filters.categories}
                onChange={(e) => handleFilterChange('categories', e.target.value)}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => (
                      <Chip key={value} label={value} size="small" />
                    ))}
                  </Box>
                )}
              >
                {categoryOptions.map((category) => (
                  <MenuItem key={category} value={category}>
                    {category}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Date range */}
            <FormControl fullWidth>
              <InputLabel>Date Range</InputLabel>
              <Select
                value={filters.dateRange}
                onChange={(e) => handleFilterChange('dateRange', e.target.value)}
              >
                {dateRangeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Min similarity slider */}
            <Box>
              <Typography gutterBottom>Minimum Similarity: {filters.minSimilarity}</Typography>
              <Slider
                value={filters.minSimilarity}
                onChange={(e, val) => handleFilterChange('minSimilarity', val)}
                min={0}
                max={1}
                step={0.1}
                marks={[
                  { value: 0, label: '0' },
                  { value: 0.5, label: '0.5' },
                  { value: 1, label: '1' }
                ]}
              />
            </Box>

            {/* Results limit */}
            <FormControl fullWidth>
              <InputLabel>Results Limit</InputLabel>
              <Select
                value={filters.limit}
                onChange={(e) => handleFilterChange('limit', e.target.value)}
              >
                {[10, 20, 30, 50, 100].map((num) => (
                  <MenuItem key={num} value={num}>
                    {num} results
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
            <Button variant="outlined" onClick={() => setShowAdvanced(false)}>
              Cancel
            </Button>
            <Button 
              variant="contained" 
              onClick={handleAdvancedSearch}
              disabled={isLoading}
            >
              Apply Filters
            </Button>
          </Box>
        </Paper>
      </Collapse>
    </Box>
  );
};

export default SearchBar;