import React from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  Bar
} from 'recharts';
import { Box, Typography, useTheme, Paper } from '@mui/material';

const TrendGraph = ({ 
  data, 
  type = 'line',
  title,
  xAxisKey = 'date',
  lines = [],
  height = 400,
  showGrid = true,
  showLegend = true
}) => {
  const theme = useTheme();

  const colors = {
    primary: theme.palette.primary.main,
    secondary: theme.palette.secondary.main,
    success: '#4caf50',
    warning: '#ff9800',
    error: '#f44336',
    info: '#2196f3'
  };

  const getLineColor = (index) => {
    const colorKeys = Object.keys(colors);
    return colors[colorKeys[index % colorKeys.length]];
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
          <Typography variant="subtitle2">{formatDate(label)}</Typography>
          {payload.map((entry, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
              <Box sx={{ width: 12, height: 12, bgcolor: entry.color, borderRadius: '50%' }} />
              <Typography variant="body2">
                {entry.name}: {entry.value.toFixed(2)}
              </Typography>
            </Box>
          ))}
        </Paper>
      );
    }
    return null;
  };

  const renderLineChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
        <XAxis 
          dataKey={xAxisKey} 
          tickFormatter={formatDate}
          stroke="#888"
        />
        <YAxis stroke="#888" />
        <Tooltip content={<CustomTooltip />} />
        {showLegend && <Legend />}
        {lines.map((line, index) => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            name={line.name || line.key}
            stroke={line.color || getLineColor(index)}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );

  const renderAreaChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
        <XAxis dataKey={xAxisKey} tickFormatter={formatDate} stroke="#888" />
        <YAxis stroke="#888" />
        <Tooltip content={<CustomTooltip />} />
        {showLegend && <Legend />}
        {lines.map((line, index) => (
          <Area
            key={line.key}
            type="monotone"
            dataKey={line.key}
            name={line.name || line.key}
            stroke={line.color || getLineColor(index)}
            fill={line.color || getLineColor(index)}
            fillOpacity={0.3}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );

  const renderComposedChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
        <XAxis dataKey={xAxisKey} tickFormatter={formatDate} stroke="#888" />
        <YAxis stroke="#888" />
        <Tooltip content={<CustomTooltip />} />
        {showLegend && <Legend />}
        
        {lines.map((line, index) => {
          if (line.type === 'bar') {
            return (
              <Bar
                key={line.key}
                dataKey={line.key}
                name={line.name || line.key}
                fill={line.color || getLineColor(index)}
                barSize={20}
              />
            );
          } else {
            return (
              <Line
                key={line.key}
                type="monotone"
                dataKey={line.key}
                name={line.name || line.key}
                stroke={line.color || getLineColor(index)}
                strokeWidth={2}
              />
            );
          }
        })}
      </ComposedChart>
    </ResponsiveContainer>
  );

  return (
    <Box sx={{ width: '100%' }}>
      {title && (
        <Typography variant="h6" gutterBottom align="center" sx={{ mb: 2 }}>
          {title}
        </Typography>
      )}
      
      <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
        {type === 'line' && renderLineChart()}
        {type === 'area' && renderAreaChart()}
        {type === 'composed' && renderComposedChart()}
      </Paper>
    </Box>
  );
};

export default TrendGraph;