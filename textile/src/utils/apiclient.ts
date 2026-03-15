import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  storeTokens,
  clearAuthData,
} from './tokenstorage';
import { getApiBaseUrl } from './platform';

/**
 * API Client for consuming the backend
 * Handles token management, refresh token logic, and error handling
 */
class ApiClient {
  private client: AxiosInstance;
  private isRefreshing = false;
  private failedQueue: any[] = [];

  constructor() {
    this.client = axios.create({
      baseURL: getApiBaseUrl(),
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.client.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const token = await getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor for token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        // If not a 401, reject immediately
        if (error.response?.status !== 401) {
          return Promise.reject(error);
        }

        // If we're already refreshing, queue this request
        if (this.isRefreshing) {
          return new Promise((resolve, reject) => {
            this.failedQueue.push({
              onSuccess: (token: string) => {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                resolve(this.client(originalRequest));
              },
              onFailed: (err: any) => reject(err),
            });
          });
        }

        // Start token refresh
        this.isRefreshing = true;

        try {
          const refreshToken = await getRefreshToken();
          if (!refreshToken) {
            // No refresh token, clear auth and reject
            await clearAuthData();
            this.isRefreshing = false;
            this.failedQueue = [];
            return Promise.reject(error);
          }

          // Attempt to refresh
          const response = await axios.post(
            `${getApiBaseUrl()}/api/auth/refresh`,
            { refresh_token: refreshToken },
            { timeout: 5000 }
          );

          const { access_token, refresh_token, expires_in } = response.data.data;
          await storeTokens(access_token, refresh_token, expires_in);

          // Retry original request
          originalRequest.headers.Authorization = `Bearer ${access_token}`;

          // Process failed queue
          this.failedQueue.forEach((prom) => prom.onSuccess(access_token));
          this.isRefreshing = false;
          this.failedQueue = [];

          return this.client(originalRequest);
        } catch (refreshError) {
          // Refresh failed, clear auth and reject
          await clearAuthData();
          this.isRefreshing = false;
          this.failedQueue = [];
          return Promise.reject(refreshError);
        }
      }
    );
  }

  /**
   * Get the axios instance for advanced usage
   */
  getClient(): AxiosInstance {
    return this.client;
  }

  /**
   * Convenience methods
   */
  get = (url: string, config?: any) => this.client.get(url, config);
  post = (url: string, data?: any, config?: any) =>
    this.client.post(url, data, config);
  put = (url: string, data?: any, config?: any) =>
    this.client.put(url, data, config);
  delete = (url: string, config?: any) => this.client.delete(url, config);
  patch = (url: string, data?: any, config?: any) =>
    this.client.patch(url, data, config);
}

// Export singleton instance
export const apiClient = new ApiClient();

/**
 * Type for API responses from backend
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

/**
 * Default error handler for API calls
 */
export function handleApiError(error: any): string {
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message) {
    return error.message;
  }
  return 'An error occurred. Please try again.';
}