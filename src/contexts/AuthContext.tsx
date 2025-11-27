// src/contexts/AuthContext.tsx
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import axios from 'axios';
import Logger from '../utils/logger';
import Geolocation from '@react-native-community/geolocation';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserData {
  id: string;
  email: string;
  phone?: string;
  profilePic?: string;
  location?: { latitude: number; longitude: number; address: string };
  ridesDone: number;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: UserData | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string, phone: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Axios Instance with Interceptors
const api = axios.create({
  baseURL: 'http://localhost:3000/api', // Update to your server IP for testing on device
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      Logger.warn('Unauthorized, logging out');
      logout();
    }
    return Promise.reject(error);
  }
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserData | null>(null);
  const queryClient = useQueryClient();

  // Restore authentication state on app load
  useEffect(() => {
    const restoreAuth = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          try {
            // Attempt to validate token with backend
            const response = await api.get('/api/validate-token');
            if (response.data.user) {
              setUser(response.data.user);
              queryClient.setQueryData(['user'], response.data.user);
            } else {
              await AsyncStorage.removeItem('token');
            }
          } catch (validationError) {
            Logger.error('Token validation failed, attempting local restore', validationError);
            // Fallback: Try to restore user data from AsyncStorage if previously saved
            const savedUser = await AsyncStorage.getItem('user');
            if (savedUser) {
              setUser(JSON.parse(savedUser));
              queryClient.setQueryData(['user'], JSON.parse(savedUser));
            } else {
              await AsyncStorage.removeItem('token');
            }
          }
        }
      } catch (error) {
        Logger.error('Auth restoration error', error);
        await AsyncStorage.removeItem('token');
      }
    };
    restoreAuth();
  }, [queryClient]);

  const fetchLocation = async (): Promise<{ latitude: number; longitude: number; address: string }> => {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const address = 'Approximate address (use Google Maps API for precision)'; // Placeholder
          resolve({ latitude, longitude, address });
        },
        (error) => {
          Logger.error('Geolocation error', error);
          reject(new Error('Failed to fetch location'));
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    });
  };

  const registerMutation = useMutation({
    mutationFn: async ({ email, password, phone }: { email: string; password: string; phone: string }) => {
      const location = await fetchLocation();
      const response = await api.post('/register', { email, password, phone, location });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.user) {
        setUser(data.user);
        AsyncStorage.setItem('token', data.token);
        AsyncStorage.setItem('user', JSON.stringify(data.user)); // Save user data
        queryClient.setQueryData(['user'], data.user);
      } else {
        throw new Error('User data not returned from server');
      }
    },
    onError: (error) => Logger.error('Registration error', error),
  });

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await api.post('/login', { email, password });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.user) {
        setUser(data.user);
        AsyncStorage.setItem('token', data.token);
        AsyncStorage.setItem('user', JSON.stringify(data.user)); // Save user data
        queryClient.setQueryData(['user'], data.user);
      } else {
        throw new Error('User data not returned from server');
      }
    },
    onError: (error) => Logger.error('Login error', error),
  });

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    queryClient.clear();
    Logger.info('User logged out');
  };

  const register = async (email: string, password: string, phone: string) => {
    await registerMutation.mutateAsync({ email, password, phone });
  };

  const login = async (email: string, password: string) => {
    await loginMutation.mutateAsync({ email, password });
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!user, user, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}