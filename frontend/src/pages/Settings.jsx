import React, { useState, useEffect } from 'react';
import {
  Grid,
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Divider,
  Alert,
  Snackbar,
  Card,
  CardContent,
  IconButton,
  Tooltip,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction
} from '@mui/material';
import {
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Api as ApiIcon,
  Storage as StorageIcon,
  Palette as PaletteIcon,
  Notifications as NotificationsIcon,
  Security as SecurityIcon
} from '@mui/icons-material';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
  const { darkMode, toggleDarkMode } = useTheme();
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    // API Settings
    apiUrl: 'http://localhost:8000',
    newsApiKey: '••••••••••••••••',
    openAiKey: '',
    
    // Collection Settings
    autoCollect: true,
    collectionInterval: 60,
    maxArticlesPerRun: 100,
    defaultDaysBack: 1,
    
    // Analysis Settings
    defaultSentimentModel: 'vader',
    enableBatchAnalysis: true,
    minConfidence: 0.6,
    
    // Search Settings
    defaultSearchMode: 'semantic',
    maxSearchResults: 20,
    enableHybridSearch: true,
    
    // Notification Settings
    emailNotifications: false,
    notifyOnCollection: true,
    notifyOnError: true,
    
    // Display Settings
    itemsPerPage: 12,
    showSentimentBadges: true,
    compactView: false
  });

  const [showApiKey, setShowApiKey] = useState({});
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = () => {
    setLoading(true);
    
    // Save to localStorage
    localStorage.setItem('appSettings', JSON.stringify(settings));
    
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setSaved(true);
    }, 1000);
  };

  const handleResetSettings = () => {
    if (window.confirm('Reset all settings to default values?')) {
      // Reset to defaults
      const defaultSettings = {
        apiUrl: 'http://localhost:8000',
        newsApiKey: '',
        openAiKey: '',
        autoCollect: true,
        collectionInterval: 60,
        maxArticlesPerRun: 100,
        defaultDaysBack: 1,
        defaultSentimentModel: 'vader',
        enableBatchAnalysis: true,
        minConfidence: 0.6,
        defaultSearchMode: 'semantic',
        maxSearchResults: 20,
        enableHybridSearch: true,
        emailNotifications: false,
        notifyOnCollection: true,
        notifyOnError: true,
        itemsPerPage: 12,
        showSentimentBadges: true,
        compactView: false
      };
      
      setSettings(defaultSettings);
      localStorage.setItem('appSettings', JSON.stringify(defaultSettings));
    }
  };

  const handleClearCache = () => {
    if (window.confirm('Clear all cached data? This will not affect your saved settings.')) {
      localStorage.removeItem('searchHistory');
      localStorage.removeItem('recentAnalyses');
      // Clear other caches
      setSaved(true);
    }
  };

  const toggleApiKeyVisibility = (key) => {
    setShowApiKey(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const renderApiKeyField = (label, key) => (
    <TextField
      fullWidth
      label={label}
      type={showApiKey[key] ? 'text' : 'password'}
      value={settings[key]}
      onChange={(e) => handleSettingChange(key, e.target.value)}
      margin="normal"
      size="small"
      InputProps={{
        endAdornment: (
          <IconButton onClick={() => toggleApiKeyVisibility(key)} edge="end">
            {showApiKey[key] ? <VisibilityOffIcon /> : <VisibilityIcon />}
          </IconButton>
        )
      }}
    />
  );

  const tabs = [
    { id: 'general', label: 'General', icon: <ApiIcon /> },
    { id: 'collection', label: 'Collection', icon: <StorageIcon /> },
    { id: 'analysis', label: 'Analysis', icon: <ApiIcon /> },
    { id: 'search', label: 'Search', icon: <ApiIcon /> },
    { id: 'notifications', label: 'Notifications', icon: <NotificationsIcon /> },
    { id: 'display', label: 'Display', icon: <PaletteIcon /> },
    { id: 'security', label: 'Security', icon: <SecurityIcon /> }
  ];

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Settings
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            onClick={handleResetSettings}
            disabled={loading}
          >
            Reset
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSaveSettings}
            disabled={loading}
          >
            Save Changes
          </Button>
        </Box>
      </Box>

      {loading && <LinearProgress sx={{ mb: 3 }} />}

      <Grid container spacing={3}>
        {/* Sidebar Tabs */}
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 2, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
            <List>
              {tabs.map((tab) => (
                <ListItem
                  key={tab.id}
                  button
                  selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    {tab.icon}
                    <ListItemText primary={tab.label} />
                  </Box>
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Settings Content */}
        <Grid item xs={12} md={9}>
          <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
            {/* General Settings */}
            {activeTab === 'general' && (
              <>
                <Typography variant="h6" gutterBottom>
                  General Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <TextField
                  fullWidth
                  label="API URL"
                  value={settings.apiUrl}
                  onChange={(e) => handleSettingChange('apiUrl', e.target.value)}
                  margin="normal"
                  size="small"
                  helperText="Backend API endpoint URL"
                />
                
                {renderApiKeyField('NewsAPI Key', 'newsApiKey')}
                {renderApiKeyField('OpenAI API Key', 'openAiKey')}
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={darkMode}
                      onChange={toggleDarkMode}
                    />
                  }
                  label="Dark Mode"
                  sx={{ mt: 2 }}
                />
              </>
            )}

            {/* Collection Settings */}
            {activeTab === 'collection' && (
              <>
                <Typography variant="h6" gutterBottom>
                  Collection Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.autoCollect}
                      onChange={(e) => handleSettingChange('autoCollect', e.target.checked)}
                    />
                  }
                  label="Auto-collect news"
                  sx={{ mb: 2 }}
                />
                
                <TextField
                  fullWidth
                  label="Collection Interval (minutes)"
                  type="number"
                  value={settings.collectionInterval}
                  onChange={(e) => handleSettingChange('collectionInterval', parseInt(e.target.value))}
                  margin="normal"
                  size="small"
                  disabled={!settings.autoCollect}
                  inputProps={{ min: 5, max: 1440 }}
                />
                
                <TextField
                  fullWidth
                  label="Max Articles Per Run"
                  type="number"
                  value={settings.maxArticlesPerRun}
                  onChange={(e) => handleSettingChange('maxArticlesPerRun', parseInt(e.target.value))}
                  margin="normal"
                  size="small"
                  inputProps={{ min: 10, max: 500 }}
                />
                
                <TextField
                  fullWidth
                  label="Default Days Back"
                  type="number"
                  value={settings.defaultDaysBack}
                  onChange={(e) => handleSettingChange('defaultDaysBack', parseInt(e.target.value))}
                  margin="normal"
                  size="small"
                  inputProps={{ min: 1, max: 30 }}
                />
              </>
            )}

            {/* Analysis Settings */}
            {activeTab === 'analysis' && (
              <>
                <Typography variant="h6" gutterBottom>
                  Analysis Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Default Sentiment Model</InputLabel>
                  <Select
                    value={settings.defaultSentimentModel}
                    onChange={(e) => handleSettingChange('defaultSentimentModel', e.target.value)}
                    label="Default Sentiment Model"
                  >
                    <MenuItem value="vader">VADER</MenuItem>
                    <MenuItem value="textblob">TextBlob</MenuItem>
                    <MenuItem value="ensemble">Ensemble</MenuItem>
                  </Select>
                </FormControl>
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.enableBatchAnalysis}
                      onChange={(e) => handleSettingChange('enableBatchAnalysis', e.target.checked)}
                    />
                  }
                  label="Enable Batch Analysis"
                  sx={{ mb: 2, display: 'block' }}
                />
                
                <TextField
                  fullWidth
                  label="Minimum Confidence Threshold"
                  type="number"
                  value={settings.minConfidence}
                  onChange={(e) => handleSettingChange('minConfidence', parseFloat(e.target.value))}
                  margin="normal"
                  size="small"
                  inputProps={{ min: 0, max: 1, step: 0.1 }}
                  helperText="Results below this confidence will be marked as uncertain"
                />
              </>
            )}

            {/* Search Settings */}
            {activeTab === 'search' && (
              <>
                <Typography variant="h6" gutterBottom>
                  Search Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Default Search Mode</InputLabel>
                  <Select
                    value={settings.defaultSearchMode}
                    onChange={(e) => handleSettingChange('defaultSearchMode', e.target.value)}
                    label="Default Search Mode"
                  >
                    <MenuItem value="semantic">Semantic</MenuItem>
                    <MenuItem value="hybrid">Hybrid</MenuItem>
                    <MenuItem value="keyword">Keyword</MenuItem>
                  </Select>
                </FormControl>
                
                <TextField
                  fullWidth
                  label="Max Search Results"
                  type="number"
                  value={settings.maxSearchResults}
                  onChange={(e) => handleSettingChange('maxSearchResults', parseInt(e.target.value))}
                  margin="normal"
                  size="small"
                  inputProps={{ min: 5, max: 100 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.enableHybridSearch}
                      onChange={(e) => handleSettingChange('enableHybridSearch', e.target.checked)}
                    />
                  }
                  label="Enable Hybrid Search"
                  sx={{ mt: 2 }}
                />
              </>
            )}

            {/* Notification Settings */}
            {activeTab === 'notifications' && (
              <>
                <Typography variant="h6" gutterBottom>
                  Notification Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.emailNotifications}
                      onChange={(e) => handleSettingChange('emailNotifications', e.target.checked)}
                    />
                  }
                  label="Email Notifications"
                  sx={{ mb: 2, display: 'block' }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.notifyOnCollection}
                      onChange={(e) => handleSettingChange('notifyOnCollection', e.target.checked)}
                    />
                  }
                  label="Notify on Collection Complete"
                  sx={{ mb: 2, display: 'block', ml: 4 }}
                  disabled={!settings.emailNotifications}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.notifyOnError}
                      onChange={(e) => handleSettingChange('notifyOnError', e.target.checked)}
                    />
                  }
                  label="Notify on Errors"
                  sx={{ mb: 2, display: 'block', ml: 4 }}
                  disabled={!settings.emailNotifications}
                />
              </>
            )}

            {/* Display Settings */}
            {activeTab === 'display' && (
              <>
                <Typography variant="h6" gutterBottom>
                  Display Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <TextField
                  fullWidth
                  label="Items Per Page"
                  type="number"
                  value={settings.itemsPerPage}
                  onChange={(e) => handleSettingChange('itemsPerPage', parseInt(e.target.value))}
                  margin="normal"
                  size="small"
                  inputProps={{ min: 6, max: 48 }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.showSentimentBadges}
                      onChange={(e) => handleSettingChange('showSentimentBadges', e.target.checked)}
                    />
                  }
                  label="Show Sentiment Badges"
                  sx={{ mt: 2, display: 'block' }}
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.compactView}
                      onChange={(e) => handleSettingChange('compactView', e.target.checked)}
                    />
                  }
                  label="Compact View"
                  sx={{ mt: 2, display: 'block' }}
                />
              </>
            )}

            {/* Security Settings */}
            {activeTab === 'security' && (
              <>
                <Typography variant="h6" gutterBottom>
                  Security Settings
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <Card sx={{ mb: 3, bgcolor: darkMode ? '#2d2d2d' : '#f5f5f5' }}>
                  <CardContent>
                    <Typography variant="subtitle1" gutterBottom>
                      Session Management
                    </Typography>
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={() => {
                        localStorage.clear();
                        window.location.reload();
                      }}
                    >
                      Clear All Local Data
                    </Button>
                  </CardContent>
                </Card>
                
                <Card sx={{ bgcolor: darkMode ? '#2d2d2d' : '#f5f5f5' }}>
                  <CardContent>
                    <Typography variant="subtitle1" gutterBottom>
                      Cache Management
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant="outlined"
                        onClick={handleClearCache}
                      >
                        Clear Search Cache
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={() => {
                          localStorage.removeItem('recentAnalyses');
                          setSaved(true);
                        }}
                      >
                        Clear Analysis History
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Save Success Snackbar */}
      <Snackbar
        open={saved}
        autoHideDuration={3000}
        onClose={() => setSaved(false)}
      >
        <Alert severity="success" onClose={() => setSaved(false)}>
          Settings saved successfully!
        </Alert>
      </Snackbar>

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

export default Settings;