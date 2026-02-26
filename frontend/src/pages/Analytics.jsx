import React, { useState } from 'react';
import {
  Grid,
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  LinearProgress,
  Alert,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  Source as SourceIcon,
  Category as CategoryIcon,
  Timeline as TimelineIcon,
  Assessment as AssessmentIcon
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useTheme } from '../context/ThemeContext';
import { newsAPI, sentimentAPI, searchAPI } from '../api/endpoints';
import SentimentChart from '../components/Charts/SentimentChart';
import TrendGraph from '../components/Charts/TrendGraph';

const Analytics = () => {
  const { darkMode } = useTheme();
  const [timeRange, setTimeRange] = useState(30);
  const [tabValue, setTabValue] = useState(0);
  const [error, setError] = useState(null);

  // Fetch news stats
  const { data: newsStats, isLoading: newsLoading } = useQuery(
    ['newsStats', timeRange],
    () => newsAPI.getStats(timeRange).then(res => res.data),
    {
      onError: (err) => setError('Failed to load news statistics')
    }
  );

  // Fetch sentiment stats
  const { data: sentimentStats, isLoading: sentimentLoading } = useQuery(
    ['sentimentStats', timeRange],
    () => sentimentAPI.getStats(timeRange).then(res => res.data),
    {
      onError: (err) => setError('Failed to load sentiment statistics')
    }
  );

  // Fetch sentiment trend
  const { data: sentimentTrend, isLoading: trendLoading } = useQuery(
    ['sentimentTrend', timeRange],
    () => sentimentAPI.getTrend(timeRange).then(res => res.data),
    {
      onError: (err) => setError('Failed to load sentiment trend')
    }
  );

  // Fetch search stats
  const { data: searchStats, isLoading: searchLoading } = useQuery(
    'searchStats',
    () => searchAPI.getStats().then(res => res.data),
    {
      onError: (err) => setError('Failed to load search statistics')
    }
  );

  // Fetch sources stats
  const { data: sourcesStats, isLoading: sourcesLoading } = useQuery(
    'sourcesStats',
    () => newsAPI.getSources().then(res => res.data),
    {
      onError: (err) => setError('Failed to load sources statistics')
    }
  );

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );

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

  if (newsLoading || sentimentLoading || trendLoading || searchLoading || sourcesLoading) {
    return (
      <Box sx={{ width: '100%', mt: 4 }}>
        <LinearProgress />
        <Typography align="center" sx={{ mt: 2 }}>Loading analytics...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Analytics Dashboard
        </Typography>
        
        <FormControl sx={{ minWidth: 200 }} size="small">
          <InputLabel>Time Range</InputLabel>
          <Select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            label="Time Range"
          >
            <MenuItem value={7}>Last 7 Days</MenuItem>
            <MenuItem value={14}>Last 14 Days</MenuItem>
            <MenuItem value={30}>Last 30 Days</MenuItem>
            <MenuItem value={90}>Last 90 Days</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Overview Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Articles"
            value={newsStats?.total_articles || 0}
            icon={<AssessmentIcon />}
            color="#1976d2"
            subtitle="Across all sources"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Sources"
            value={sourcesStats?.sources?.length || 0}
            icon={<SourceIcon />}
            color="#4caf50"
            subtitle="News sources monitored"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg Sentiment"
            value={sentimentStats?.average_polarity?.toFixed(2) || '0.00'}
            icon={<TrendingUpIcon />}
            color="#ff9800"
            subtitle="Overall sentiment score"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Search Queries"
            value={searchStats?.retriever?.total_documents || 0}
            icon={<TimelineIcon />}
            color="#f44336"
            subtitle="Total searchable documents"
          />
        </Grid>
      </Grid>

      {/* Main Tabs */}
      <Paper sx={{ mb: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="Sentiment Analysis" icon={<TrendingUpIcon />} iconPosition="start" />
          <Tab label="Source Analytics" icon={<SourceIcon />} iconPosition="start" />
          <Tab label="Category Performance" icon={<CategoryIcon />} iconPosition="start" />
          <Tab label="Search Metrics" icon={<TimelineIcon />} iconPosition="start" />
        </Tabs>
      </Paper>

      {/* Sentiment Analysis Tab */}
      <TabPanel value={tabValue} index={0}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Sentiment Distribution
              </Typography>
              <SentimentChart
                data={sentimentStats}
                type="pie"
              />
            </Paper>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Sentiment Metrics
              </Typography>
              <TableContainer>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell>Total Analyzed</TableCell>
                      <TableCell align="right">{sentimentStats?.total_articles}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Positive Articles</TableCell>
                      <TableCell align="right">{sentimentStats?.distribution?.positive}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Neutral Articles</TableCell>
                      <TableCell align="right">{sentimentStats?.distribution?.neutral}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Negative Articles</TableCell>
                      <TableCell align="right">{sentimentStats?.distribution?.negative}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Average Polarity</TableCell>
                      <TableCell align="right">{sentimentStats?.average_polarity?.toFixed(3)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Average Confidence</TableCell>
                      <TableCell align="right">{(sentimentStats?.average_confidence * 100).toFixed(1)}%</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>

          <Grid item xs={12}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Sentiment Trend Over Time
              </Typography>
              <TrendGraph
                data={sentimentTrend?.trend || []}
                type="line"
                lines={[
                  { key: 'polarity', name: 'Polarity', color: '#1976d2' },
                  { key: 'positive_count', name: 'Positive', color: '#4caf50' },
                  { key: 'neutral_count', name: 'Neutral', color: '#ff9800' },
                  { key: 'negative_count', name: 'Negative', color: '#f44336' }
                ]}
                height={400}
              />
            </Paper>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Source Analytics Tab */}
      <TabPanel value={tabValue} index={1}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Source Performance
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Source</TableCell>
                      <TableCell align="right">Article Count</TableCell>
                      <TableCell align="right">Avg Sentiment</TableCell>
                      <TableCell align="right">Performance</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sourcesStats?.sources?.map((source) => (
                      <TableRow key={source.source}>
                        <TableCell>{source.source}</TableCell>
                        <TableCell align="right">{source.count}</TableCell>
                        <TableCell align="right">{source.avg_polarity?.toFixed(3)}</TableCell>
                        <TableCell align="right">
                          <Chip
                            label={source.avg_polarity > 0.1 ? 'Positive' : 
                                   source.avg_polarity < -0.1 ? 'Negative' : 'Neutral'}
                            size="small"
                            sx={{
                              bgcolor: source.avg_polarity > 0.1 ? '#4caf50' :
                                      source.avg_polarity < -0.1 ? '#f44336' : '#ff9800',
                              color: '#fff'
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Articles by Source
              </Typography>
              <TrendGraph
                data={sourcesStats?.sources?.map(s => ({
                  name: s.source,
                  count: s.count
                })) || []}
                type="composed"
                lines={[
                  { key: 'count', name: 'Article Count', type: 'bar', color: '#1976d2' }
                ]}
                xAxisKey="name"
                height={400}
              />
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Source Sentiment Comparison
              </Typography>
              <TrendGraph
                data={sourcesStats?.sources?.map(s => ({
                  name: s.source,
                  polarity: s.avg_polarity || 0
                })) || []}
                type="composed"
                lines={[
                  { key: 'polarity', name: 'Avg Polarity', type: 'bar', color: '#ff9800' }
                ]}
                xAxisKey="name"
                height={400}
              />
            </Paper>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Category Performance Tab */}
      <TabPanel value={tabValue} index={2}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Category Analytics
              </Typography>
              <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                Category analytics will be displayed here based on your data
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Search Metrics Tab */}
      <TabPanel value={tabValue} index={3}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Search Engine Stats
              </Typography>
              <TableContainer>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell>Total Documents</TableCell>
                      <TableCell align="right">{searchStats?.retriever?.total_documents || 0}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Index Type</TableCell>
                      <TableCell align="right">{searchStats?.retriever?.index_type || 'N/A'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Embedding Dimension</TableCell>
                      <TableCell align="right">{searchStats?.retriever?.embedding_dimension || 0}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Index Size</TableCell>
                      <TableCell align="right">{searchStats?.retriever?.index_size || 0}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Top K Results</TableCell>
                      <TableCell align="right">{searchStats?.settings?.top_k || 5}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Chunk Size</TableCell>
                      <TableCell align="right">{searchStats?.settings?.chunk_size || 500}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Model Information
              </Typography>
              <TableContainer>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell>Embedding Model</TableCell>
                      <TableCell align="right">{searchStats?.settings?.embedding_model || 'N/A'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Database Connected</TableCell>
                      <TableCell align="right">
                        <Chip
                          label={searchStats?.database_connected ? 'Yes' : 'No'}
                          color={searchStats?.database_connected ? 'success' : 'error'}
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>

          <Grid item xs={12}>
            <Paper sx={{ p: 3, bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
              <Typography variant="h6" gutterBottom>
                Index Location
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                {searchStats?.retriever?.index_path || 'No index found'}
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: 'monospace', mt: 1 }}>
                {searchStats?.retriever?.metadata_path || 'No metadata found'}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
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

export default Analytics;