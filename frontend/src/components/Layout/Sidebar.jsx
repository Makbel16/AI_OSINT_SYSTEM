import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Collapse,
  Divider,
  Box,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Feed as FeedIcon,
  SentimentSatisfied as SentimentIcon,
  Search as SearchIcon,
  Analytics as AnalyticsIcon,
  Settings as SettingsIcon,
  ExpandLess,
  ExpandMore,
  Article,
  TrendingUp,
  Source,
  Category
} from '@mui/icons-material';
import { useTheme as useCustomTheme } from '../../context/ThemeContext';

const drawerWidth = 250;

const Sidebar = ({ open, toggleSidebar }) => {
  const location = useLocation();
  const theme = useTheme();
  const { darkMode } = useCustomTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [openSubmenu, setOpenSubmenu] = useState({});

  const handleSubmenuClick = (menu) => {
    setOpenSubmenu(prev => ({ ...prev, [menu]: !prev[menu] }));
  };

  const menuItems = [
    {
      title: 'Dashboard',
      path: '/dashboard',
      icon: <DashboardIcon />,
    },
    {
      title: 'News Feed',
      path: '/news',
      icon: <FeedIcon />,
    },
    {
      title: 'Sentiment Analysis',
      path: '/sentiment',
      icon: <SentimentIcon />,
      submenu: [
        { title: 'Overview', path: '/sentiment', icon: <TrendingUp /> },
        { title: 'By Article', path: '/sentiment/articles', icon: <Article /> },
        { title: 'By Source', path: '/sentiment/sources', icon: <Source /> },
      ]
    },
    {
      title: 'RAG Search',
      path: '/search',
      icon: <SearchIcon />,
      submenu: [
        { title: 'Semantic Search', path: '/search', icon: <SearchIcon /> },
        { title: 'Similar Articles', path: '/search/similar', icon: <Article /> },
        { title: 'Generate Answer', path: '/search/generate', icon: <TrendingUp /> },
      ]
    },
    {
      title: 'Analytics',
      path: '/analytics',
      icon: <AnalyticsIcon />,
    },
    {
      title: 'Settings',
      path: '/settings',
      icon: <SettingsIcon />,
    },
  ];

  const drawer = (
    <Box sx={{ overflow: 'auto', height: '100%', bgcolor: darkMode ? '#1e1e1e' : '#fff' }}>
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          AI-OSINT
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Intelligence Platform
        </Typography>
      </Box>
      
      <Divider />
      
      <List sx={{ pt: 1 }}>
        {menuItems.map((item) => (
          <React.Fragment key={item.title}>
            {item.submenu ? (
              <>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => handleSubmenuClick(item.title)}
                    selected={location.pathname.startsWith(item.path)}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText primary={item.title} />
                    {openSubmenu[item.title] ? <ExpandLess /> : <ExpandMore />}
                  </ListItemButton>
                </ListItem>
                
                <Collapse in={openSubmenu[item.title]} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding>
                    {item.submenu.map((subItem) => (
                      <ListItemButton
                        key={subItem.title}
                        component={NavLink}
                        to={subItem.path}
                        selected={location.pathname === subItem.path}
                        sx={{ pl: 4 }}
                        onClick={() => isMobile && toggleSidebar()}
                      >
                        <ListItemIcon sx={{ minWidth: 40 }}>
                          {subItem.icon}
                        </ListItemIcon>
                        <ListItemText primary={subItem.title} />
                      </ListItemButton>
                    ))}
                  </List>
                </Collapse>
              </>
            ) : (
              <ListItem disablePadding>
                <ListItemButton
                  component={NavLink}
                  to={item.path}
                  selected={location.pathname === item.path}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText primary={item.title} />
                </ListItemButton>
              </ListItem>
            )}
          </React.Fragment>
        ))}
      </List>
      
      <Divider sx={{ my: 2 }} />
      
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
          System Status
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main' }} />
          <Typography variant="caption">API Connected</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main' }} />
          <Typography variant="caption">Database Online</Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
    >
      {isMobile ? (
        <Drawer
          variant="temporary"
          open={open}
          onClose={toggleSidebar}
          ModalProps={{ keepMounted: true }}
          sx={{
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              bgcolor: darkMode ? '#1e1e1e' : '#fff'
            },
          }}
        >
          {drawer}
        </Drawer>
      ) : (
        <Drawer
          variant="permanent"
          sx={{
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              bgcolor: darkMode ? '#1e1e1e' : '#fff',
              borderRight: darkMode ? '1px solid #333' : '1px solid #e0e0e0'
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      )}
    </Box>
  );
};

export default Sidebar;