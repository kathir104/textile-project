import { useState, useEffect, useCallback } from 'react';
import { apiClient, ApiResponse } from '../utils/apiclient';
import {
  storeTokens,
  storeUser,
  getStoredUser,
  clearAuthData,
  hasValidTokens,
} from '../utils/tokenstorage';

export interface AuthUser {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'customer' | 'user' | 'business' | 'admin' | 'accountant' | 'manager';
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  user: AuthUser;
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

/**
 * Hook for authentication management
 * Handles login, register, logout, and persistent authentication
 */
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth state from storage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Instead of relying solely on access token validity, try to restore
        // a session using whatever tokens are available.  The apiClient
        // interceptor will automatically refresh an expired access token
        // if a refresh token exists.
        const storedUser = await getStoredUser();

        if (storedUser) {
          // optimistic auth state while we validate the token
          setUser(storedUser);
          setIsAuthenticated(true);
        }

        // call the /me endpoint to verify or refresh tokens
        const result = await getCurrentUser();
        if (result.success && result.data) {
          setUser(result.data);
          setIsAuthenticated(true);
        } else {
          // if refresh failed or user invalid, clear everything
          await clearAuthData();
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error('Failed to initialize auth:', err);
        // if an error occurred during verification, clear stored data
        await clearAuthData();
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Register
  const register = useCallback(
    async (
      email: string,
      password: string,
      firstName: string,
      lastName: string,
      phone?: string
    ) => {
      setIsLoading(true);
      setError(null);

      // normalize before sending
      const cleanEmail = email.trim().toLowerCase();

      try {
        const payload: any = { email: cleanEmail, password, firstName, lastName };
        if (phone) payload.phone = phone;
        console.log('Sending registration payload', payload);
        const response = await apiClient.post(
          '/api/auth/register',
          payload
        );

        console.log('Registration response', response.data);
        const { user, access_token, refresh_token, expires_in } = response.data.data!;

        // Store tokens and user
        await storeTokens(access_token, refresh_token, expires_in);
        await storeUser(user);

        setUser(user);
        setIsAuthenticated(true);

        return { success: true, data: user };
      } catch (err: any) {
        console.error('Registration error', err);
        const errorMessage =
          err.response?.data?.error || 'Registration failed. Please try again.';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Login
  const login = useCallback(async (email: string, password: string, role?: string) => {
    setIsLoading(true);
    setError(null);

    // normalization keeps front and backend in sync
    const cleanEmail = email.trim().toLowerCase();

    try {
      const url = role ? `/api/auth/login/${role}` : '/api/auth/login';
      console.log('Login request to', url, { email: cleanEmail });
      const response = await apiClient.post(
        url,
        { email: cleanEmail, password }
      );
      console.log('Login response', response.data);
      const { user, access_token, refresh_token, expires_in } = response.data.data!;

      // Store tokens and user
      await storeTokens(access_token, refresh_token, expires_in);
      await storeUser(user);

      setUser(user);
      setIsAuthenticated(true);

      return { success: true, data: user };
    } catch (err: any) {
      console.error('Login error', err);
      const errorMessage =
        err.response?.data?.error || 'Login failed. Please check your credentials.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Logout
  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Call logout endpoint (optional - for server-side cleanup)
      await apiClient.post('/api/auth/logout').catch(() => {
        // Ignore errors during logout
      });

      // Clear local data
      await clearAuthData();

      setUser(null);
      setIsAuthenticated(false);

      return { success: true };
    } catch (err: any) {
      const errorMessage = 'Logout failed. Please try again.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get current user
  const getCurrentUser = useCallback(async () => {
    try {
      const response = await apiClient.get(
        '/api/auth/me'
      );

      const userData = response.data.data!;
      await storeUser(userData);
      setUser(userData);

      return { success: true, data: userData };
    } catch (err: any) {
      const errorMessage = 'Failed to fetch user data.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, []);

  // Update profile
  const updateProfile = useCallback(async (profileData: Partial<AuthUser>) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiClient.put(
        '/api/auth/profile',
        profileData
      );

      const updatedUser = response.data.data!;
      await storeUser(updatedUser);
      setUser(updatedUser);

      return { success: true, data: updatedUser };
    } catch (err: any) {
      const errorMessage = 'Failed to update profile.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated,
    error,
    register,
    login,
    logout,
    getCurrentUser,
    updateProfile,
  };
}
