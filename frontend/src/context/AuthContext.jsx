import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));

  useEffect(() => {
    // Check if user is logged in on mount
    if (token) {
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      // In production, fetch user profile from API
      // const response = await apiClient.get('/api/auth/profile');
      // setUser(response.data);
      
      // For demo, set mock user
      setUser({
        id: '1',
        name: 'Demo User',
        email: 'user@example.com',
        role: 'admin'
      });
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      // In production, call login API
      // const response = await apiClient.post('/api/auth/login', { email, password });
      // const { token, user } = response.data;
      
      // For demo, simulate login
      const mockToken = 'mock_jwt_token_' + Date.now();
      const mockUser = {
        id: '1',
        name: 'Demo User',
        email: email,
        role: 'admin'
      };
      
      localStorage.setItem('auth_token', mockToken);
      setToken(mockToken);
      setUser(mockUser);
      
      toast.success('Login successful!');
      return { success: true };
    } catch (error) {
      toast.error('Login failed: ' + (error.response?.data?.detail || 'Invalid credentials'));
      return { success: false, error };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setUser(null);
    toast.success('Logged out successfully');
  };

  const value = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};