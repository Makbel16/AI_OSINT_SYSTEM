import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  CardActions,
  Button,
  Chip,
  Box,
  IconButton,
  Collapse,
  Avatar,
  CardHeader,
  Tooltip
} from '@mui/material';
import {
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Share as ShareIcon,
  ExpandMore as ExpandMoreIcon,
  OpenInNew as OpenInNewIcon,
  Analytics as AnalyticsIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { formatDistanceToNow } from 'date-fns';
import SentimentBadge from './SentimentBadge';
import { useTheme } from '../../context/ThemeContext';

const ExpandMore = styled((props) => {
  const { expand, ...other } = props;
  return <IconButton {...other} />;
})(({ theme, expand }) => ({
  transform: !expand ? 'rotate(0deg)' : 'rotate(180deg)',
  marginLeft: 'auto',
  transition: theme.transitions.create('transform', {
    duration: theme.transitions.duration.shortest,
  }),
}));

const NewsCard = ({ article, onViewDetails, onAnalyze }) => {
  const { darkMode } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [favorited, setFavorited] = useState(false);
  
  const {
    id,
    title,
    summary,
    content,
    url,
    source,
    author,
    published_at,
    image_url,
    category,
    sentiment
  } = article;

  const handleExpandClick = () => {
    setExpanded(!expanded);
  };

  const handleFavorite = () => {
    setFavorited(!favorited);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: title,
        text: summary,
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
      // Show toast notification
    }
  };

  const timeAgo = published_at 
    ? formatDistanceToNow(new Date(published_at), { addSuffix: true })
    : 'Unknown date';

  return (
    <Card sx={{ 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      bgcolor: darkMode ? '#1e1e1e' : '#fff',
      transition: 'transform 0.2s, box-shadow 0.2s',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: darkMode 
          ? '0 8px 16px rgba(0,0,0,0.4)' 
          : '0 8px 16px rgba(0,0,0,0.1)',
      }
    }}>
      <CardHeader
        avatar={
          <Avatar sx={{ bgcolor: 'primary.main' }}>
            {source?.charAt(0).toUpperCase()}
          </Avatar>
        }
        action={
          <Tooltip title="Analyze Sentiment">
            <IconButton onClick={() => onAnalyze(id)} size="small">
              <AnalyticsIcon />
            </IconButton>
          </Tooltip>
        }
        title={source}
        subheader={timeAgo}
        titleTypographyProps={{ variant: 'subtitle2' }}
        subheaderTypographyProps={{ variant: 'caption' }}
      />
      
      {image_url && (
        <CardMedia
          component="img"
          height="140"
          image={image_url}
          alt={title}
          sx={{ objectFit: 'cover' }}
        />
      )}
      
      <CardContent sx={{ flexGrow: 1 }}>
        <Typography gutterBottom variant="h6" component="h2" sx={{ fontSize: '1rem', fontWeight: 'bold' }}>
          {title}
        </Typography>
        
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {summary || (content?.substring(0, 150) + '...')}
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
          {category && (
            <Chip label={category} size="small" variant="outlined" />
          )}
          {author && (
            <Chip label={author} size="small" variant="outlined" />
          )}
        </Box>
        
        {sentiment && (
          <Box sx={{ mt: 2 }}>
            <SentimentBadge sentiment={sentiment} />
          </Box>
        )}
      </CardContent>
      
      <CardActions disableSpacing>
        <IconButton onClick={handleFavorite} color={favorited ? 'error' : 'default'}>
          {favorited ? <FavoriteIcon /> : <FavoriteBorderIcon />}
        </IconButton>
        
        <IconButton onClick={handleShare}>
          <ShareIcon />
        </IconButton>
        
        <Button 
          size="small" 
          endIcon={<OpenInNewIcon />}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Read More
        </Button>
        
        <ExpandMore
          expand={expanded}
          onClick={handleExpandClick}
          aria-expanded={expanded}
          aria-label="show more"
        >
          <ExpandMoreIcon />
        </ExpandMore>
      </CardActions>
      
      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <CardContent>
          <Typography paragraph variant="body2">
            {content || 'Full content not available.'}
          </Typography>
          
          {sentiment && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Sentiment Analysis:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Polarity: {sentiment.polarity?.toFixed(3)} | 
                Confidence: {(sentiment.confidence * 100).toFixed(1)}%
              </Typography>
            </Box>
          )}
          
          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
            <Button 
              size="small" 
              variant="contained" 
              onClick={() => onViewDetails(id)}
            >
              View Full Analysis
            </Button>
          </Box>
        </CardContent>
      </Collapse>
    </Card>
  );
};

export default NewsCard;