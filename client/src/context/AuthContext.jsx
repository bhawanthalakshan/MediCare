import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLoggedInUser = async () => {
      const token = localStorage.getItem('medicare_token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.data);
          } else {
            localStorage.removeItem('medicare_token');
          }
        } catch (error) {
          console.error('Failed to restore auth session:', error);
          localStorage.removeItem('medicare_token');
        }
      }
      setLoading(false);
    };

    checkLoggedInUser();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      const userData = res.data.data;
      localStorage.setItem('medicare_token', userData.token);
      setUser(userData);
      return userData;
    }
  };

  const register = async (name, email, password, phone) => {
    const res = await api.post('/auth/register', { name, email, password, phone, role: 'patient' });
    if (res.data.success) {
      const userData = res.data.data;
      localStorage.setItem('medicare_token', userData.token);
      setUser(userData);
      return userData;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // ignore
    } finally {
      localStorage.removeItem('medicare_token');
      setUser(null);
    }
  };

  const updateProfileState = (updatedProfile) => {
    setUser((prev) => (prev ? { ...prev, profile: updatedProfile } : prev));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfileState }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
