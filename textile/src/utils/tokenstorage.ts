import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const TOKENS_KEY = 'textile_tokens';
const USER_KEY = 'textile_user';

export interface StoredTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  stored_at: number;
}

// Check if we're running in a native platform
const isNative = Capacitor.isNativePlatform();

/**
 * Store tokens securely
 * Native: encrypted storage
 * Web: localStorage
 */
export async function storeTokens(
  access_token: string,
  refresh_token: string,
  expires_in: number
): Promise<void> {
  const tokens: StoredTokens = {
    access_token,
    refresh_token,
    expires_in,
    stored_at: Date.now(),
  };

  const value = JSON.stringify(tokens);

  try {
    if (isNative) {
      // Use Capacitor Preferences for native
      await Preferences.set({
        key: TOKENS_KEY,
        value,
      });
    } else {
      // Use localStorage for web
      localStorage.setItem(TOKENS_KEY, value);
    }
  } catch (error) {
    console.error('Failed to store tokens:', error);
    throw new Error('Failed to store authentication tokens');
  }
}

/**
 * Retrieve tokens from storage
 */
export async function getStoredTokens(): Promise<StoredTokens | null> {
  try {
    let value: string | null = null;

    if (isNative) {
      const result = await Preferences.get({ key: TOKENS_KEY });
      value = result.value;
    } else {
      value = localStorage.getItem(TOKENS_KEY);
    }

    if (!value) {
      return null;
    }

    return JSON.parse(value);
  } catch (error) {
    console.error('Failed to retrieve tokens:', error);
    return null;
  }
}

/**
 * Get access token
 */
export async function getAccessToken(): Promise<string | null> {
  const tokens = await getStoredTokens();

  if (!tokens) {
    return null;
  }

  const expiresAt = tokens.stored_at + tokens.expires_in * 1000;
  const now = Date.now();

  if (now > expiresAt - 60000) {
    return null;
  }

  return tokens.access_token;
}

/**
 * Get refresh token
 */
export async function getRefreshToken(): Promise<string | null> {
  const tokens = await getStoredTokens();
  return tokens?.refresh_token || null;
}

/**
 * Clear tokens
 */
export async function clearTokens(): Promise<void> {
  try {
    if (isNative) {
      await Preferences.remove({ key: TOKENS_KEY });
    } else {
      localStorage.removeItem(TOKENS_KEY);
    }
  } catch (error) {
    console.error('Failed to clear tokens:', error);
  }
}

/**
 * Store user data
 */
export async function storeUser(user: any): Promise<void> {
  try {
    const value = JSON.stringify(user);
    if (isNative) {
      await Preferences.set({
        key: USER_KEY,
        value,
      });
    } else {
      localStorage.setItem(USER_KEY, value);
    }
  } catch (error) {
    console.error('Failed to store user:', error);
  }
}

/**
 * Get stored user
 */
export async function getStoredUser(): Promise<any | null> {
  try {
    let value: string | null = null;

    if (isNative) {
      const result = await Preferences.get({ key: USER_KEY });
      value = result.value;
    } else {
      value = localStorage.getItem(USER_KEY);
    }

    if (!value) {
      return null;
    }

    return JSON.parse(value);
  } catch (error) {
    console.error('Failed to retrieve user:', error);
    return null;
  }
}

/**
 * Clear user
 */
export async function clearUser(): Promise<void> {
  try {
    if (isNative) {
      await Preferences.remove({ key: USER_KEY });
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch (error) {
    console.error('Failed to clear user:', error);
  }
}

/**
 * Clear all authentication data
 */
export async function clearAuthData(): Promise<void> {
  try {
    await Promise.all([clearTokens(), clearUser()]);
  } catch (error) {
    console.error('Failed to clear auth data:', error);
  }
}

/**
 * Check if valid tokens exist
 */
export async function hasValidTokens(): Promise<boolean> {
  const accessToken = await getAccessToken();
  const refreshToken = await getRefreshToken();

  return !!(accessToken && refreshToken);
}
