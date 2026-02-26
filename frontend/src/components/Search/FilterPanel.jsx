import React from 'react';
import {
  Paper,
  Box,
  Typography,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Radio,
  RadioGroup,
  Slider,
  Button,
  Divider,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  FilterList as FilterIcon,
  Clear as ClearIcon,
  Save as SaveIcon
} from '@mui/icons-material';
import { useTheme } from '../../context/ThemeContext';

const FilterPanel = ({ 
  filters, 
  onFilterChange, 
  onClearFilters,
  onSaveFilter,
  savedFilters = [],
  isLoading = false
}) => {
  const { darkMode } = useTheme();

  const sourceOptions = [
    'NewsAPI',
    'BBC',
    'CNN',
    'Reuters',
    'TechCrunch',
    'The Verge',
    'Wired',
    'NY Times'
  ];

  const categoryOptions = [
    'Technology',
    'Business',
    'Politics',
    'Health',
    'Science',
    'Sports',
    'Entertainment',
    'General'
  ];

  const sortOptions = [
    { value: 'relevance', label: 'Relevance' },
    { value: 'date_desc', label: 'Newest First' },
    { value: 'date_asc', label: 'Oldest First' },
    { value: 'sentiment', label: 'Sentiment Score' }
  ];

  const handleSourceToggle = (source) => {
    const newSources = filters.sources?.includes(source)
      ? filters.sources.filter(s => s !== source)
      : [...(filters.sources || []), source];
    
    onFilterChange('sources', newSources);
  };

  const handleCategoryToggle = (category) => {
    const newCategories = filters.categories?.includes(category)
      ? filters.categories.filter(c => c !== category)
      : [...(filters.categories || []), category];
    
    onFilterChange('categories', newCategories);
  };

  const handleDateRangeChange = (range) => {
    onFilterChange('dateRange', range);
  };

  const handleSentimentChange = (sentiment) => {
    onFilterChange('sentiment', sentiment);
  };

  return (
    <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FilterIcon color="primary" />
          <Typography variant="h6">Filters</Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Clear all filters">
            <IconButton size="small" onClick={onClearFilters} disabled={isLoading}>
              <ClearIcon />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Save current filters">
            <IconButton size="small" onClick={onSaveFilter} disabled={isLoading}>
              <SaveIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Saved filters */}
      {savedFilters.length > 0 && (
        <>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom color="text.secondary">
              Saved Filters
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {savedFilters.map((filter, index) => (
                <Chip
                  key={index}
                  label={filter.name}
                  onClick={() => onFilterChange('saved', filter)}
                  size="small"
                  color="primary"
                  variant="outlined"
                />
              ))}
            </Box>
          </Box>
          <Divider sx={{ my: 2 }} />
        </>
      )}

      {/* Sources filter */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Sources
        </Typography>
        <FormGroup>
          {sourceOptions.slice(0, 6).map((source) => (
            <FormControlLabel
              key={source}
              control={
                <Checkbox
                  checked={filters.sources?.includes(source) || false}
                  onChange={() => handleSourceToggle(source)}
                  size="small"
                  disabled={isLoading}
                />
              }
              label={source}
            />
          ))}
        </FormGroup>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Categories filter */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Categories
        </Typography>
        <FormGroup>
          {categoryOptions.slice(0, 6).map((category) => (
            <FormControlLabel
              key={category}
              control={
                <Checkbox
                  checked={filters.categories?.includes(category) || false}
                  onChange={() => handleCategoryToggle(category)}
                  size="small"
                  disabled={isLoading}
                />
              }
              label={category}
            />
          ))}
        </FormGroup>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Date range */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Date Range
        </Typography>
        <RadioGroup
          value={filters.dateRange || 'all'}
          onChange={(e) => handleDateRangeChange(e.target.value)}
        >
          <FormControlLabel value="all" control={<Radio size="small" />} label="All Time" />
          <FormControlLabel value="today" control={<Radio size="small" />} label="Today" />
          <FormControlLabel value="week" control={<Radio size="small" />} label="This Week" />
          <FormControlLabel value="month" control={<Radio size="small" />} label="This Month" />
          <FormControlLabel value="year" control={<Radio size="small" />} label="This Year" />
        </RadioGroup>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Sentiment filter */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Sentiment
        </Typography>
        <RadioGroup
          value={filters.sentiment || 'all'}
          onChange={(e) => handleSentimentChange(e.target.value)}
        >
          <FormControlLabel value="all" control={<Radio size="small" />} label="All" />
          <FormControlLabel value="positive" control={<Radio size="small" />} label="Positive" />
          <FormControlLabel value="neutral" control={<Radio size="small" />} label="Neutral" />
          <FormControlLabel value="negative" control={<Radio size="small" />} label="Negative" />
        </RadioGroup>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Sort by */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Sort By
        </Typography>
        <RadioGroup
          value={filters.sortBy || 'relevance'}
          onChange={(e) => onFilterChange('sortBy', e.target.value)}
        >
          {sortOptions.map((option) => (
            <FormControlLabel
              key={option.value}
              value={option.value}
              control={<Radio size="small" />}
              label={option.label}
            />
          ))}
        </RadioGroup>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Min similarity slider */}
      <Box sx={{ mb: 3 }}>
        <Typography gutterBottom>
          Min Similarity: {filters.minSimilarity || 0.5}
        </Typography>
        <Slider
          value={filters.minSimilarity || 0.5}
          onChange={(e, val) => onFilterChange('minSimilarity', val)}
          min={0}
          max={1}
          step={0.1}
          disabled={isLoading}
        />
      </Box>

      {/* Apply button */}
      <Button
        fullWidth
        variant="contained"
        onClick={() => onFilterChange('apply', true)}
        disabled={isLoading}
        sx={{ mt: 2 }}
      >
        Apply Filters
      </Button>
    </Paper>
  );
};

export default FilterPanel;