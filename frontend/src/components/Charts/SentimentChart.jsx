import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { Box, Typography, useTheme } from '@mui/material';

const COLORS = {
  positive: '#4caf50',
  neutral: '#ff9800',
  negative: '#f44336'
};

const SentimentChart = ({ data, type = 'pie', title }) => {
  const theme = useTheme();
  
  const formatData = () => {
    if (type === 'pie' && data.distribution) {
      return [
        { name: 'Positive', value: data.distribution.positive, color: COLORS.positive },
        { name: 'Neutral', value: data.distribution.neutral, color: COLORS.neutral },
        { name: 'Negative', value: data.distribution.negative, color: COLORS.negative }
      ].filter(item => item.value > 0);
    }
    
    if (type === 'bar' && Array.isArray(data)) {
      return data;
    }
    
    if (type === 'line' && Array.isArray(data)) {
      return data;
    }
    
    return [];
  };

  const chartData = formatData();

  const renderPieChart = () => (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );

  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="positive" fill={COLORS.positive} />
        <Bar dataKey="neutral" fill={COLORS.neutral} />
        <Bar dataKey="negative" fill={COLORS.negative} />
      </BarChart>
    </ResponsiveContainer>
  );

  const renderLineChart = () => (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="polarity" stroke={COLORS.positive} />
        <Line type="monotone" dataKey="positive_count" stroke={COLORS.positive} />
        <Line type="monotone" dataKey="neutral_count" stroke={COLORS.neutral} />
        <Line type="monotone" dataKey="negative_count" stroke={COLORS.negative} />
      </LineChart>
    </ResponsiveContainer>
  );

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 300 }}>
      {title && (
        <Typography variant="h6" gutterBottom align="center">
          {title}
        </Typography>
      )}
      
      {type === 'pie' && renderPieChart()}
      {type === 'bar' && renderBarChart()}
      {type === 'line' && renderLineChart()}
    </Box>
  );
};

export default SentimentChart;