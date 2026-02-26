import React from 'react';
import { Box, Container, Typography, Link, IconButton, Divider } from '@mui/material';
import { GitHub, Twitter, LinkedIn, Email } from '@mui/icons-material';
import { useTheme } from '../../context/ThemeContext';

const Footer = () => {
  const { darkMode } = useTheme();
  const currentYear = new Date().getFullYear();

  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        mt: 'auto',
        backgroundColor: darkMode ? '#1e1e1e' : '#f5f5f5',
        borderTop: darkMode ? '1px solid #333' : '1px solid #e0e0e0',
        ml: { sm: '250px' },
        width: { sm: `calc(100% - 250px)` },
      }}
    >
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              © {currentYear} AI-OSINT System. All rights reserved.
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Version 1.0.0
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            <IconButton size="small" color="inherit" component={Link} href="https://github.com" target="_blank">
              <GitHub fontSize="small" />
            </IconButton>
            <IconButton size="small" color="inherit" component={Link} href="https://twitter.com" target="_blank">
              <Twitter fontSize="small" />
            </IconButton>
            <IconButton size="small" color="inherit" component={Link} href="https://linkedin.com" target="_blank">
              <LinkedIn fontSize="small" />
            </IconButton>
            <IconButton size="small" color="inherit" component={Link} href="mailto:info@example.com">
              <Email fontSize="small" />
            </IconButton>
          </Box>
        </Box>
        
        <Divider sx={{ my: 2 }} />
        
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Link href="#" color="inherit" underline="hover" variant="caption">
            Privacy Policy
          </Link>
          <Link href="#" color="inherit" underline="hover" variant="caption">
            Terms of Service
          </Link>
          <Link href="#" color="inherit" underline="hover" variant="caption">
            Contact Us
          </Link>
          <Link href="#" color="inherit" underline="hover" variant="caption">
            Documentation
          </Link>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;