import React, { useState } from 'react';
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

const SentimentAnalysis = () => {
  const { darkMode } = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [inputText, setInputText] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [batchTexts, setBatchTexts] = useState(['', '', '']);
  const [selectedModel, setSelectedModel] = useState('vader');
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);

  // Fetch sentiment stats
  const { data: statsData, isLoading: statsLoading } = useQuery(
    'sentimentStats',
    () => sentimentAPI.getStats(30).then(res => res.data)
  );

  // Fetch sentiment trend
  const { data: trendData, isLoading: trendLoading } = useQuery(
    'sentimentTrend',
    () => sentimentAPI.getTrend(14).then(res => res.data)
  );

  // Fetch available models
  const { data: modelsData } = useQuery(
    'sentimentModels',
    () => sentimentAPI.getModels().then(res => res.data)
  );

  // Analyze single text mutation
  const analyzeMutation = useMutation(
    (data) => sentimentAPI.analyze(data.text, data.model),
    {
      onSuccess: (data) => {
        setAnalysisResult(data);
        // Add to history
        setHistory(prev => [
          {
            text: inputText.substring(0, 50) + '...',
            result: data,
            timestamp: new Date().toISOString()
          },
          ...prev.slice(0, 9)
        ]);
      },
      onError: (error) => {
        setError('Analysis failed: ' + error.message);
      }
    }
  );

  // Batch analyze mutation
  const batchAnalyzeMutation = useMutation(
    (data) => sentimentAPI.analyzeBatch(data.texts, data.model),
    {
      onSuccess: (data) => {
        setAnalysisResult(data);
      },
      onError: (error) => {
        setError('Batch analysis failed: ' + error.message);
      }
    }
  );

  // Switch model mutation
  const switchModelMutation = useMutation(
    (modelName) => sentimentAPI.switchModel(modelName)
  );

  const handleAnalyze = () => {
    if (!inputText.trim()) {
      setError('Please enter some text to analyze');
      return;
    }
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
    switch(sentiment) {
      case 'positive': return '#4caf50';
      case 'negative': return '#f44336';
      default: return '#ff9800';
    }
  };

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );

  return (
    <Box sx={{ flexGrow: 1 }}>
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
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={8}>
            <Typography variant="caption" color="text.secondary">
              Active Model: {modelsData?.active_model || selectedModel}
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
            {analysisResult && (
              <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
                <Typography variant="h6" gutterBottom>
                  Analysis Result
                </Typography>
                
                <Box sx={{ mb: 3 }}>
                  <Chip
                    label={analysisResult.sentiment?.toUpperCase() || analysisResult.class?.toUpperCase()}
                    sx={{
                      bgcolor: getSentimentColor(analysisResult.sentiment || analysisResult.class),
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
                    <Typography variant="h6">
                      {analysisResult.polarity?.toFixed(3)}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Confidence
                    </Typography>
                    <Typography variant="h6">
                      {(analysisResult.confidence * 100).toFixed(1)}%
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Subjectivity
                    </Typography>
                    <Typography variant="h6">
                      {analysisResult.subjectivity?.toFixed(3)}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Model Used
                    </Typography>
                    <Typography variant="h6">
                      {analysisResult.model_used?.toUpperCase()}
                    </Typography>
                  </Grid>
                </Grid>

                {analysisResult.details && (
                  <>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="subtitle2" gutterBottom>
                      Detailed Scores
                    </Typography>
                    <pre style={{ 
                      background: darkMode ? '#333' : '#f5f5f5',
                      padding: '1rem',
                      borderRadius: '4px',
                      overflow: 'auto'
                    }}>
                      {JSON.stringify(analysisResult.details, null, 2)}
                    </pre>
                  </>
                )}
              </Paper>
            )}
          </Grid>
        </Grid>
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

          {batchAnalyzeMutation.data && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Batch Results
              </Typography>
              
              <Typography variant="subtitle2" gutterBottom>
                Summary
              </Typography>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="success.main">
                      {batchAnalyzeMutation.data.summary?.positive || 0}
                    </Typography>
                    <Typography variant="caption">Positive</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="warning.main">
                      {batchAnalyzeMutation.data.summary?.neutral || 0}
                    </Typography>
                    <Typography variant="caption">Neutral</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="error.main">
                      {batchAnalyzeMutation.data.summary?.negative || 0}
                    </Typography>
                    <Typography variant="caption">Negative</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4">
                      {batchAnalyzeMutation.data.summary?.avg_polarity?.toFixed(2) || '0'}
                    </Typography>
                    <Typography variant="caption">Avg Polarity</Typography>
                  </Paper>
                </Grid>
              </Grid>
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
                    Total Articles Analyzed: {statsData.total_articles}
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    Average Polarity: {statsData.average_polarity?.toFixed(3)}
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    Average Confidence: {(statsData.average_confidence * 100).toFixed(1)}%
                  </Typography>
                  <Typography variant="body1" gutterBottom>
                    Period: {statsData.period_days} days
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
                          label={item.result.sentiment || item.result.class}
                          size="small"
                          sx={{
                            bgcolor: getSentimentColor(item.result.sentiment || item.result.class),
                            color: '#fff'
                          }}
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(item.timestamp).toLocaleString()}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        Polarity: {item.result.polarity?.toFixed(3)} | 
                        Confidence: {(item.result.confidence * 100).toFixed(1)}%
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
            placeholder="Enter text to compare across all models..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            sx={{ mb: 2 }}
          />
          
          <Button
            variant="contained"
            onClick={() => {
              if (inputText.trim()) {
                // This would call a comparison endpoint
                sentimentAPI.advancedAnalysis(inputText)
                  .then(res => setAnalysisResult(res.data))
                  .catch(err => setError(err.message));
              }
            }}
            disabled={!inputText.trim()}
          >
            Compare Models
          </Button>

          {analysisResult?.individual_results && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                Comparison Results
              </Typography>
              
              <Grid container spacing={2}>
                {Object.entries(analysisResult.individual_results).map(([model, result]) => (
                  <Grid item xs={12} md={4} key={model}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          {model.toUpperCase()}
                        </Typography>
                        <Chip
                          label={result.class?.toUpperCase()}
                          size="small"
                          sx={{
                            bgcolor: getSentimentColor(result.class),
                            color: '#fff',
                            mb: 2
                          }}
                        />
                        <Typography variant="body2">
                          Polarity: {result.polarity?.toFixed(3)}
                        </Typography>
                        <Typography variant="body2">
                          Confidence: {(result.confidence * 100).toFixed(1)}%
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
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