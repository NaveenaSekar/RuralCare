import React, { createContext, useContext, useState, useEffect } from 'react';
import { geolocationService } from '../services/geolocationService';
import { api } from '../services/api';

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
  const [userLocation, setUserLocation] = useState(null);

  const normalizeUser = (u) => {
    if (!u) return null;
    const nameForAvatar = u.name || (u.email ? u.email.split('@')[0] : 'User');
    return {
      ...u,
      userType: u.userType || u.role || 'patient',
      avatar: u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(nameForAvatar)}&background=2563eb&color=fff`
    };
  };

  useEffect(() => {
    const init = async () => {
      try {
        // Restore location if recent
        const storedLocation = geolocationService.getStoredLocation();
        if (storedLocation && geolocationService.isLocationRecent(storedLocation)) {
          setUserLocation(storedLocation);
        }

        const token = localStorage.getItem('token');
        if (token) {
          // Validate token by fetching current user
          const res = await api.get('/api/auth/me');
          const freshUser = normalizeUser(res.data.user);
          setUser(freshUser);
          localStorage.setItem('user', JSON.stringify(freshUser));
        } else {
          // Fallback to stored user (unauthenticated UI)
          const storedUser = localStorage.getItem('user');
          if (storedUser) setUser(normalizeUser(JSON.parse(storedUser)));
        }
      } catch (e) {
        // Invalid token; clear and continue unauthenticated
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    const { user: userResp, token } = res.data;
    const normalized = normalizeUser(userResp);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(normalized));
    setUser(normalized);
    return normalized;
  };

  const signup = async ({ name, email, phone, password }) => {
    const res = await api.post('/api/auth/register', { name, email, phone, password });
    const { user: userResp, token } = res.data;
    const normalized = normalizeUser(userResp);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(normalized));
    setUser(normalized);
    return normalized;
  };

  const fetchProfile = async () => {
    const res = await api.get('/api/auth/me');
    const normalized = normalizeUser(res.data.user);
    setUser(normalized);
    localStorage.setItem('user', JSON.stringify(normalized));
    return normalized;
  };

  const updateProfile = async (updates) => {
    const res = await api.put('/api/users/profile', updates);
    const normalized = normalizeUser(res.data.user);
    setUser(normalized);
    localStorage.setItem('user', JSON.stringify(normalized));
    return normalized;
  };

  const logout = () => {
    setUser(null);
    setUserLocation(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    geolocationService.clearStoredLocation();
  };

  const requestLocationPermission = async () => {
    try {
      const location = await geolocationService.getCurrentLocation();
      setUserLocation(location);
      geolocationService.storeLocation(location);
      return location;
    } catch (error) {
      console.error('Location permission error:', error);
      throw error;
    }
  };

  const updateUserLocation = (location) => {
    setUserLocation(location);
    geolocationService.storeLocation(location);
  };

  const value = {
    user,
    userLocation,
    login,
    signup,
    logout,
    fetchProfile,
    updateProfile,
    loading,
    requestLocationPermission,
    updateUserLocation
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
