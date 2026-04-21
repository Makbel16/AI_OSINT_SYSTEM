import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import {
  SentimentSatisfied as PositiveIcon,
  SentimentNeutral as NeutralIcon,
  SentimentDissatisfied as NegativeIcon
} from '@mui/icons-material';

const SentimentBadge = ({ sentiment }) => {
  const getSentimentConfig = () => {
    const sentimentClass = sentiment?.class || sentiment?.sentiment_class || 'neutral';
    const polarity = sentiment?.polarity ?? 0;
    const confidence = sentiment?.confidence ?? 0;
    
    // Format values for display
    const polarityFormatted = polarity ? polarity.toFixed(3) : 'N/A';
    const confidenceFormatted = confidence ? `${(confidence * 100).toFixed(1)}%` : 'N/A';
    
    switch(sentimentClass.toLowerCase()) {
      case 'positive':
        return {
          icon: <PositiveIcon />,
          color: 'success',
          label: 'Positive',
          tooltip: `Polarity: ${polarityFormatted} | Confidence: ${confidenceFormatted}`
        };
      case 'negative':
        return {
          icon: <NegativeIcon />,
          color: 'error',
          label: 'Negative',
          tooltip: `Polarity: ${polarityFormatted} | Confidence: ${confidenceFormatted}`
        };
      default:
        return {
          icon: <NeutralIcon />,
          color: 'warning',
          label: 'Neutral',
          tooltip: `Polarity: ${polarityFormatted} | Confidence: ${confidenceFormatted}`
        };
    }
  };

  const config = getSentimentConfig();

  return (
    <Tooltip title={config.tooltip}>
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        size="small"
        variant="outlined"
        sx={{ fontWeight: 'medium' }}
      />
    </Tooltip>
  );
};

export default SentimentBadge;