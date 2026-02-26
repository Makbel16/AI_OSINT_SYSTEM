/**
 * Application constants
 */

// API Endpoints
export const API_ENDPOINTS = {
  NEWS: '/api/news',
  SENTIMENT: '/api/sentiment',
  SEARCH: '/api/search',
  HEALTH: '/health'
};

// Sentiment classes
export const SENTIMENT_CLASSES = {
  POSITIVE: 'positive',
  NEUTRAL: 'neutral',
  NEGATIVE: 'negative'
};

// Sentiment colors
export const SENTIMENT_COLORS = {
  positive: '#4caf50',
  neutral: '#ff9800',
  negative: '#f44336'
};

// News categories
export const NEWS_CATEGORIES = [
  'Technology',
  'Business',
  'Politics',
  'Health',
  'Science',
  'Sports',
  'Entertainment',
  'General'
];

// News sources
export const NEWS_SOURCES = [
  'NewsAPI',
  'BBC',
  'CNN',
  'Reuters',
  'TechCrunch',
  'The Verge',
  'Wired',
  'NY Times',
  'The Guardian',
  'AP News'
];

// Date range options
export const DATE_RANGES = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' }
];

// Sort options
export const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Newest First' },
  { value: 'date_asc', label: 'Oldest First' },
  { value: 'relevance', label: 'Relevance' },
  { value: 'sentiment', label: 'Sentiment Score' },
  { value: 'source', label: 'Source' }
];

// Sentiment models
export const SENTIMENT_MODELS = [
  { value: 'vader', label: 'VADER', description: 'Good for social media and short text' },
  { value: 'textblob', label: 'TextBlob', description: 'Good for general text' },
  { value: 'ensemble', label: 'Ensemble', description: 'Combines multiple models' }
];

// Search modes
export const SEARCH_MODES = [
  { value: 'semantic', label: 'Semantic Search', icon: '🔍', description: 'AI-powered meaning-based search' },
  { value: 'hybrid', label: 'Hybrid Search', icon: '🔄', description: 'Combines semantic and keyword search' },
  { value: 'keyword', label: 'Keyword Search', icon: '📝', description: 'Traditional keyword matching' },
  { value: 'contextual', label: 'Contextual Search', icon: '📚', description: 'Returns context for LLM' }
];

// Chart types
export const CHART_TYPES = {
  PIE: 'pie',
  BAR: 'bar',
  LINE: 'line',
  AREA: 'area',
  COMPOSED: 'composed'
};

// Local storage keys
export const STORAGE_KEYS = {
  THEME: 'theme',
  AUTH_TOKEN: 'auth_token',
  USER: 'user',
  SETTINGS: 'appSettings',
  SEARCH_HISTORY: 'searchHistory',
  RECENT_ANALYSES: 'recentAnalyses',
  BOOKMARKS: 'bookmarks'
};

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 12,
  LIMIT_OPTIONS: [6, 12, 24, 48, 100]
};

// HTTP Status codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  SERVER_ERROR: 500
};

// Error messages
export const ERROR_MESSAGES = {
  NETWORK: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  SERVER: 'Server error. Please try again later.',
  DEFAULT: 'An error occurred. Please try again.'
};

// Toast notification durations (ms)
export const TOAST_DURATION = {
  SHORT: 2000,
  MEDIUM: 4000,
  LONG: 6000
};

// Animation durations (ms)
export const ANIMATION = {
  FAST: 200,
  MEDIUM: 300,
  SLOW: 500
};

// Default chart colors
export const CHART_COLORS = [
  '#1976d2', // blue
  '#4caf50', // green
  '#ff9800', // orange
  '#f44336', // red
  '#9c27b0', // purple
  '#00bcd4', // cyan
  '#ffeb3b', // yellow
  '#795548'  // brown
];

// App version
export const APP_VERSION = '1.0.0';

// App name
export const APP_NAME = 'AI-OSINT System';

// Routes
export const ROUTES = {
  DASHBOARD: '/dashboard',
  NEWS: '/news',
  SENTIMENT: '/sentiment',
  SEARCH: '/search',
  ANALYTICS: '/analytics',
  SETTINGS: '/settings',
  LOGIN: '/login',
  REGISTER: '/register'
};