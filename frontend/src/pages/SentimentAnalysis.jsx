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
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Alert,
  Snackbar,
  Tab,
  Tabs,
  Divider,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  SentimentSatisfied as SentimentIcon,
  Analytics as AnalyticsIcon,
  Article as ArticleIcon,
  History as HistoryIcon,
  Compare as CompareIcon,
  Clear as ClearIcon
} from '@mui/icons-material';
import { useQuery, useMutation } from 'react-query';
import { useTheme } from '../context/ThemeContext';
import { sentimentAPI } from '../api/endpoints';
import SentimentChart from '../components/Charts/SentimentChart';
import TrendGraph from '../components/Charts/TrendGraph';
import { useLocation } from 'react-router-dom';

const SentimentAnalysis = () => {
  const { darkMode } = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [inputText, setInputText] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [batchTexts, setBatchTexts] = useState(['', '', '']);
  const [selectedModel, setSelectedModel] = useState('vader');
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const location = useLocation();

  // Switch default tab based on sub-route
  useEffect(() => {
    if (location.pathname === '/sentiment/articles') {
      setTabValue(3);
    } else if (location.pathname === '/sentiment/sources') {
      setTabValue(2);
    } else {
      setTabValue(0);
    }
  }, [location.pathname]);

  // Fetch sentiment stats
  const { data: statsData, isLoading: statsLoading } = useQuery(
    'sentimentStats',
    () => sentimentAPI.getStats(30).then(res => res.data || res)
  );

  // Fetch sentiment trend
  const { data: trendData, isLoading: trendLoading } = useQuery(
    'sentimentTrend',
    () => sentimentAPI.getTrend(14).then(res => res.data || res)
  );

  // Fetch available models
  const { data: modelsData } = useQuery(
    'sentimentModels',
    () => sentimentAPI.getModels().then(res => res.data || res)
  );

  // Analyze single text mutation
  const analyzeMutation = useMutation(
    (data) => sentimentAPI.analyze(data.text, data.model),
    {
      onSuccess: (response) => {
        // Handle both response formats (with or without data wrapper)
        const result = response.data || response;
        console.log('API Response:', result);
        // Clear compare flag for single analysis
        setAnalysisResult({ ...result, _isCompareResult: false });
        
        // Add to history
        setHistory(prev => [
          {
            text: inputText.substring(0, 50) + '...',
            result: result,
            timestamp: new Date().toISOString()
          },
          ...prev.slice(0, 9)
        ]);
      },
      onError: (error) => {
        console.error('API Error:', error);
        setError('Analysis failed: ' + (error.response?.data?.detail || error.message));
      }
    }
  );

  // Batch analyze mutation
  const batchAnalyzeMutation = useMutation(
    (data) => sentimentAPI.analyzeBatch(data.texts, data.model),
    {
      onSuccess: (response) => {
        const result = response.data || response;
        console.log('Batch API Response:', result);
        setBatchResult(result);
      },
      onError: (error) => {
        console.error('Batch API Error:', error);
        setError('Batch analysis failed: ' + error.message);
      }
    }
  );

  // Switch model mutation
  const switchModelMutation = useMutation(
    (modelName) => sentimentAPI.switchModel(modelName),
    {
      onSuccess: (response) => {
        const result = response.data || response;
        console.log('Model switched:', result);
      },
      onError: (error) => {
        console.error('Switch model error:', error);
      }
    }
  );

  const handleAnalyze = () => {
    if (!inputText.trim()) {
      setError('Please enter some text to analyze');
      return;
    }
    console.log('Sending request with text:', inputText);
    console.log('Selected model:', selectedModel);
    analyzeMutation.mutate({ text: inputText, model: selectedModel });
  };

  const handleBatchAnalyze = () => {
    const validTexts = batchTexts.filter(t => t.trim());
    if (validTexts.length === 0) {
      setError('Please enter at least one text to analyze');
      return;
    }
    batchAnalyzeMutation.mutate({ texts: validTexts, model: selectedModel });
  };

  const handleModelChange = (model) => {
    setSelectedModel(model);
    switchModelMutation.mutate(model);
  };

  const handleClear = () => {
    setInputText('');
    setAnalysisResult(null);
    setBatchResult(null);
  };

  const handleAddBatchField = () => {
    setBatchTexts([...batchTexts, '']);
  };

  const handleBatchTextChange = (index, value) => {
    const newBatchTexts = [...batchTexts];
    newBatchTexts[index] = value;
    setBatchTexts(newBatchTexts);
  };

  const handleRemoveBatchField = (index) => {
    if (batchTexts.length > 1) {
      setBatchTexts(batchTexts.filter((_, i) => i !== index));
    }
  };

  const getSentimentColor = (sentiment) => {
    switch(sentiment?.toLowerCase()) {
      case 'positive': return '#4caf50';
      case 'negative': return '#f44336';
      default: return '#ff9800';
    }
  };

  const formatConfidencePercent = (value) => {
    if (value !== undefined && value !== null && !isNaN(value)) {
      return `${(value * 100).toFixed(1)}%`;
    }
    return '0%';
  };

  const formatPolarity = (value) => {
    if (value !== undefined && value !== null && !isNaN(value)) {
      return value.toFixed(3);
    }
    return '0.000';
  };

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index} style={{ display: value === index ? 'block' : 'none' }}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );

  // Helper function to safely get nested values
  const getResultValue = (path) => {
    if (!analysisResult) return null;
    
    // Try direct access first
    const direct = path.split('.').reduce((obj, key) => obj?.[key], analysisResult);
    if (direct !== undefined && direct !== null) {
      // If sentiment is an object, extract the class from it
      if (path === 'sentiment' && typeof direct === 'object' && direct.class) {
        return direct.class;
      }
      return direct;
    }
    
    // Try with data wrapper
    const withData = path.split('.').reduce((obj, key) => obj?.data?.[key], analysisResult);
    if (withData !== undefined && withData !== null) {
      // If sentiment is an object, extract the class from it
      if (path === 'sentiment' && typeof withData === 'object' && withData.class) {
        return withData.class;
      }
      return withData;
    }
    
    return null;
  };

  return (
    <Box sx={{ 
      flexGrow: 1, 
      width: '100%',
      maxWidth: '100%',
      overflowX: 'hidden',
      px: { xs: 1, sm: 2, md: 3 }
    }}>
      {/* Header */}
      <Typography variant="h4" component="h1" gutterBottom>
        Sentiment Analysis
      </Typography>

      {/* Model selector */}
      <Paper sx={{ p: 2, mb: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Analysis Model</InputLabel>
              <Select
                value={selectedModel}
                onChange={(e) => handleModelChange(e.target.value)}
                label="Analysis Model"
              >
                {modelsData?.available_models?.map((model) => (
                  <MenuItem key={model} value={model}>
                    {model.toUpperCase()}
                  </MenuItem>
                )) || [
                  <MenuItem key="vader" value="vader">VADER</MenuItem>,
                  <MenuItem key="textblob" value="textblob">TEXTBLOB</MenuItem>
                ]}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={8}>
            <Typography variant="caption" color="text.secondary">
              Active Model: {modelsData?.active_model?.toUpperCase() || selectedModel?.toUpperCase() || 'VADER'}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Main tabs */}
      <Paper sx={{ mb: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="Single Analysis" icon={<SentimentIcon />} iconPosition="start" />
          <Tab label="Batch Analysis" icon={<ArticleIcon />} iconPosition="start" />
          <Tab label="Statistics" icon={<AnalyticsIcon />} iconPosition="start" />
          <Tab label="History" icon={<HistoryIcon />} iconPosition="start" />
          <Tab label="Compare" icon={<CompareIcon />} iconPosition="start" />
        </Tabs>
      </Paper>

      {/* Single Analysis Tab */}
      <TabPanel value={tabValue} index={0}>
        <Box sx={{ width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
                <Typography variant="h6" gutterBottom>
                  Enter Text for Analysis
                </Typography>
                
                <TextField
                  fullWidth
                  multiline
                  rows={6}
                  variant="outlined"
                  placeholder="Enter text to analyze sentiment..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  sx={{ mb: 2 }}
                />
                
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button
                    variant="contained"
                    onClick={handleAnalyze}
                    disabled={analyzeMutation.isLoading}
                  >
                    Analyze
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={handleClear}
                    disabled={!inputText && !analysisResult}
                  >
                    Clear
                  </Button>
                </Box>

                {analyzeMutation.isLoading && (
                  <LinearProgress sx={{ mt: 2 }} />
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              {analysisResult && !analysisResult._isCompareResult && (
                <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
                  <Typography variant="h6" gutterBottom>
                    Analysis Result
                  </Typography>
                  
                  <Box sx={{ mb: 3 }}>
                    <Chip
                      label={(() => {
                        const sentiment = getResultValue('sentiment');
                        const classValue = getResultValue('class');
                        const sentimentStr = typeof sentiment === 'string' ? sentiment : 
                                           (typeof sentiment === 'object' && sentiment?.class ? sentiment.class : null);
                        return (sentimentStr || classValue || 'NEUTRAL').toUpperCase();
                      })()}
                      sx={{
                        bgcolor: (() => {
                          const sentiment = getResultValue('sentiment');
                          const classValue = getResultValue('class');
                          const sentimentStr = typeof sentiment === 'string' ? sentiment : 
                                             (typeof sentiment === 'object' && sentiment?.class ? sentiment.class : null);
                          return getSentimentColor(sentimentStr || classValue);
                        })(),
                        color: '#fff',
                        fontWeight: 'bold',
                        fontSize: '1rem',
                        p: 2
                      }}
                    />
                  </Box>

                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Polarity
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {formatPolarity(getResultValue('polarity'))}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Confidence
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {formatConfidencePercent(getResultValue('confidence'))}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Subjectivity
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {formatPolarity(getResultValue('subjectivity'))}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Model Used
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 'bold', textTransform: 'uppercase' }}>
                        {getResultValue('model_used') || getResultValue('analyzer') || selectedModel || 'VADER'}
                      </Typography>
                    </Grid>
                  </Grid>

                  {/* Detailed Scores for VADER */}
                  {getResultValue('details.detailed_scores') && (
                    <>
                      <Divider sx={{ my: 2 }} />
                      <Typography variant="subtitle2" gutterBottom>
                        Detailed Scores
                      </Typography>
                      <Grid container spacing={1}>
                        <Grid item xs={4}>
                          <Paper sx={{ p: 1, textAlign: 'center', bgcolor: '#4caf50', color: 'white' }}>
                            <Typography variant="caption">Positive</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {formatPolarity(getResultValue('details.detailed_scores.positive'))}
                            </Typography>
                          </Paper>
                        </Grid>
                        <Grid item xs={4}>
                          <Paper sx={{ p: 1, textAlign: 'center', bgcolor: '#ff9800', color: 'white' }}>
                            <Typography variant="caption">Neutral</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {formatPolarity(getResultValue('details.detailed_scores.neutral'))}
                            </Typography>
                          </Paper>
                        </Grid>
                        <Grid item xs={4}>
                          <Paper sx={{ p: 1, textAlign: 'center', bgcolor: '#f44336', color: 'white' }}>
                            <Typography variant="caption">Negative</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {formatPolarity(getResultValue('details.detailed_scores.negative'))}
                            </Typography>
                          </Paper>
                        </Grid>
                      </Grid>
                    </>
                  )}

                  {/* Sentence Breakdown for TextBlob */}
                  {getResultValue('details.sentences') && (
                    <>
                      <Divider sx={{ my: 2 }} />
                      <Typography variant="subtitle2" gutterBottom>
                        Sentence Breakdown
                      </Typography>
                      {getResultValue('details.sentences').map((sentence, idx) => (
                        <Box key={idx} sx={{ mb: 1, p: 1, bgcolor: darkMode ? '#333' : '#f5f5f5', borderRadius: 1 }}>
                          <Typography variant="body2">"{sentence.text}"</Typography>
                          <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                            <Typography variant="caption">Polarity: {formatPolarity(sentence.polarity)}</Typography>
                            <Typography variant="caption">Subjectivity: {formatPolarity(sentence.subjectivity)}</Typography>
                          </Box>
                        </Box>
                      ))}
                    </>
                  )}

                  {/* Noun Phrases */}
                  {getResultValue('details.noun_phrases') && getResultValue('details.noun_phrases').length > 0 && (
                    <>
                      <Divider sx={{ my: 2 }} />
                      <Typography variant="subtitle2" gutterBottom>
                        Key Phrases
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {getResultValue('details.noun_phrases').map((phrase, idx) => (
                          <Chip key={idx} label={phrase} size="small" variant="outlined" />
                        ))}
                      </Box>
                    </>
                  )}
                </Paper>
              )}
            </Grid>
          </Grid>
        </Box>
      </TabPanel>

      {/* Batch Analysis Tab */}
      <TabPanel value={tabValue} index={1}>
        <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
          <Typography variant="h6" gutterBottom>
            Batch Analysis
          </Typography>
          
          {batchTexts.map((text, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                variant="outlined"
                placeholder={`Text ${index + 1}`}
                value={text}
                onChange={(e) => handleBatchTextChange(index, e.target.value)}
              />
              <IconButton 
                onClick={() => handleRemoveBatchField(index)}
                disabled={batchTexts.length === 1}
              >
                <ClearIcon />
              </IconButton>
            </Box>
          ))}
          
          <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
            <Button variant="outlined" onClick={handleAddBatchField}>
              Add Text
            </Button>
            <Button
              variant="contained"
              onClick={handleBatchAnalyze}
              disabled={batchAnalyzeMutation.isLoading}
            >
              Analyze Batch
            </Button>
          </Box>

          {batchAnalyzeMutation.isLoading && (
            <LinearProgress sx={{ mt: 2 }} />
          )}

          {/* Batch Results - FIXED VERSION */}
          {batchResult && batchResult.summary && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Batch Results
              </Typography>
              
              <Typography variant="subtitle2" gutterBottom>
                Summary
              </Typography>
              
              {/* Access the data correctly */}
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="success.main">
                      {batchResult.summary.positive || 0}
                    </Typography>
                    <Typography variant="caption">Positive</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="warning.main">
                      {batchResult.summary.neutral || 0}
                    </Typography>
                    <Typography variant="caption">Neutral</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="error.main">
                      {batchResult.summary.negative || 0}
                    </Typography>
                    <Typography variant="caption">Negative</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4">
                      {batchResult.summary.avg_polarity?.toFixed(2) || '0.00'}
                    </Typography>
                    <Typography variant="caption">Avg Polarity</Typography>
                  </Paper>
                </Grid>
              </Grid>

              {/* Show individual results */}
              {batchResult.results && batchResult.results.length > 0 && (
                <>
                  <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                    Individual Results
                  </Typography>
                  <Grid container spacing={1}>
                    {batchResult.results.map((result, idx) => (
                      <Grid item xs={12} key={idx}>
                        <Paper sx={{ 
                          p: 1.5, 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          bgcolor: darkMode ? '#333' : '#f5f5f5'
                        }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              Text {idx + 1}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Polarity: {formatPolarity(result.polarity)} | 
                              Confidence: {formatConfidencePercent(result.confidence)}
                            </Typography>
                          </Box>
                          <Chip
                            label={result.class?.toUpperCase() || 'UNKNOWN'}
                            size="small"
                            sx={{
                              bgcolor: result.class === 'positive' ? '#4caf50' :
                                      result.class === 'negative' ? '#f44336' : '#ff9800',
                              color: '#fff',
                              fontWeight: 'bold'
                            }}
                          />
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </>
              )}
            </Box>
          )}
        </Paper>
      </TabPanel>

      {/* Statistics Tab */}
      <TabPanel value={tabValue} index={2}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Sentiment Distribution (30 Days)
              </Typography>
              {statsLoading ? (
                <LinearProgress />
              ) : (
                <SentimentChart
                  data={statsData}
                  type="pie"
                />
              )}
            </Paper>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Statistics Overview
              </Typography>
              {statsData && (
                <Box>
                  <Typography variant="body1" gutterBottom>
                    Total Articles Analyzed: {statsData.total_articles || 0}
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    Average Polarity: {statsData.average_polarity?.toFixed(3) || '0.000'}
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    Average Confidence: {(statsData.average_confidence * 100)?.toFixed(1) || '0'}%
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    Period: {statsData.period_days || 30} days
                  </Typography>
                </Box>
              )}
            </Paper>
          </Grid>

          <Grid item xs={12}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Sentiment Trend (14 Days)
              </Typography>
              {trendLoading ? (
                <LinearProgress />
              ) : (
                <TrendGraph
                  data={trendData?.trend || []}
                  type="line"
                  lines={[
                    { key: 'polarity', name: 'Polarity', color: '#1976d2' },
                    { key: 'positive_count', name: 'Positive', color: '#4caf50' },
                    { key: 'neutral_count', name: 'Neutral', color: '#ff9800' },
                    { key: 'negative_count', name: 'Negative', color: '#f44336' }
                  ]}
                  height={400}
                />
              )}
            </Paper>
          </Grid>
        </Grid>
      </TabPanel>

      {/* History Tab */}
      <TabPanel value={tabValue} index={3}>
        <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
          <Typography variant="h6" gutterBottom>
            Recent Analyses
          </Typography>
          
          {history.length === 0 ? (
            <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
              No analysis history yet
            </Typography>
          ) : (
            <Grid container spacing={2}>
              {history.map((item, index) => (
                <Grid item xs={12} key={index}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="subtitle2">
                          {item.text}
                        </Typography>
                        <Chip
                          label={item.result?.sentiment?.toUpperCase() || 
                                 item.result?.class?.toUpperCase() || 
                                 'NEUTRAL'}
                          size="small"
                          sx={{
                            bgcolor: getSentimentColor(item.result?.sentiment || item.result?.class),
                            color: '#fff'
                          }}
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(item.timestamp).toLocaleString()}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        Polarity: {formatPolarity(item.result?.polarity)} | 
                        Confidence: {formatConfidencePercent(item.result?.confidence)}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Paper>
      </TabPanel>

      {/* Compare Tab */}
      <TabPanel value={tabValue} index={4}>
        <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
          <Typography variant="h6" gutterBottom>
            Model Comparison
          </Typography>
          
          <TextField
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            placeholder="Enter text to compare across all models (minimum 10 characters)..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            helperText={inputText.trim().length > 0 && inputText.trim().length < 10 
              ? `Text must be at least 10 characters (currently ${inputText.trim().length})`
              : 'Compare sentiment analysis results across all available models'}
            error={inputText.trim().length > 0 && inputText.trim().length < 10}
            sx={{ mb: 2 }}
          />
          
          <Button
            variant="contained"
            onClick={() => {
              const text = inputText.trim();
              if (!text) {
                setError('Please enter some text to compare');
                return;
              }
              
              if (text.length < 10) {
                setError('Text must be at least 10 characters long for comparison');
                return;
              }
              
              sentimentAPI.advancedAnalysis(text)
                .then(res => {
                  const result = res.data || res;
                  console.log('Comparison result:', result);
                  
                  // The backend returns {sentiment: {...}, features, emotions, readability}
                  // The sentiment object contains individual_results
                  if (result.sentiment?.individual_results) {
                    // Store only what's needed for comparison, don't overwrite single analysis result
                    setAnalysisResult({
                      individual_results: result.sentiment.individual_results,
                      sentiment: result.sentiment,
                      features: result.features,
                      emotions: result.emotions,
                      readability: result.readability,
                      _isCompareResult: true // Flag to indicate this is a compare result
                    });
                  } else if (result.individual_results) {
                    setAnalysisResult({
                      ...result,
                      _isCompareResult: true
                    });
                  } else {
                    setError('Unexpected response format from server');
                  }
                })
                .catch(err => {
                  console.error('Comparison error:', err);
                  const errorMsg = err.response?.data?.detail || err.message || 'Comparison failed';
                  setError(Array.isArray(errorMsg) ? errorMsg.join(', ') : errorMsg);
                });
            }}
            disabled={!inputText.trim() || inputText.trim().length < 10}
          >
            Compare Models
          </Button>

          {(() => {
            // Check for individual_results in various possible locations
            const individualResults = analysisResult?.individual_results || 
                                     analysisResult?.sentiment?.individual_results;
            
            if (!individualResults || Object.keys(individualResults).length === 0) {
              return null;
            }
            
            return (
              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Comparison Results
                </Typography>
                
                <Grid container spacing={2}>
                  {Object.entries(individualResults).map(([model, result]) => {
                    // Handle error cases
                    if (result.error) {
                      return (
                        <Grid item xs={12} md={4} key={model}>
                          <Card>
                            <CardContent>
                              <Typography variant="h6" gutterBottom>
                                {model.toUpperCase()}
                              </Typography>
                              <Alert severity="error">Error: {result.error}</Alert>
                            </CardContent>
                          </Card>
                        </Grid>
                      );
                    }
                    
                    return (
                      <Grid item xs={12} md={4} key={model}>
                        <Card>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              {model.toUpperCase()}
                            </Typography>
                            <Chip
                              label={result.class?.toUpperCase() || 'NEUTRAL'}
                              size="small"
                              sx={{
                                bgcolor: getSentimentColor(result.class),
                                color: '#fff',
                                mb: 2
                              }}
                            />
                            <Typography variant="body2">
                              Polarity: {formatPolarity(result.polarity)}
                            </Typography>
                            <Typography variant="body2">
                              Confidence: {formatConfidencePercent(result.confidence)}
                            </Typography>
                            {result.subjectivity !== undefined && (
                              <Typography variant="body2">
                                Subjectivity: {formatPolarity(result.subjectivity)}
                              </Typography>
                            )}
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            );
          })()}
        </Paper>
      </TabPanel>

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

export default SentimentAnalysis;