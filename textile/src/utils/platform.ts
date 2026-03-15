import { Capacitor } from '@capacitor/core';

/**
 * Get the base API URL based on the platform
 */
export function getApiBaseUrl(): string {
  const isDev = !import.meta.env.PROD;

  // Check if running in Capacitor/mobile environment
  // Note: Capacitor.isNativePlatform() returns false in web browser
  let isNative = false;
  try {
    isNative = Capacitor.isNativePlatform();
  } catch (e) {
    // Capacitor not available (web browser without plugin)
    isNative = false;
  }

  if (isNative) {
    // Mobile (Capacitor) - use the actual backend server
    // In development, use localhost with appropriate port
    // In production, use your deployed backend URL
    return import.meta.env.VITE_API_URL || 'http://10.0.2.2:5000';
  }

  // Web browser
  if (isDev) {
    return 'http://localhost:5000';
  }

  // Production web
  return import.meta.env.VITE_API_URL || 'https://api.varshatextile.com';
}

/**
 * Get platform information for debugging
 */
export function getPlatformInfo() {
  let platform = 'web';
  let isNative = false;
  let isHybrid = false;
  let isIos = false;
  let isAndroid = false;

  try {
    platform = Capacitor.getPlatform();
    isNative = Capacitor.isNativePlatform();
    isHybrid = isNative;
    isIos = platform === 'ios';
    isAndroid = platform === 'android';
  } catch (e) {
    // Capacitor not available, assume web
    platform = 'web';
    isNative = false;
  }

  return {
    isHybrid,
    isIos,
    isAndroid,
    isWeb: platform === 'web',
    isProd: import.meta.env.PROD,
    apiUrl: getApiBaseUrl(),
  };
}
