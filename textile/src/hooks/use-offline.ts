import { useEffect, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// Lazy load Capacitor Network to avoid issues in web
let capacitorNetwork: any = null;
let capacitorIsAvailable = false;

// Try to detect if we're in a Capacitor environment
try {
  // Check if we're in a native environment by looking at the URL
  capacitorIsAvailable = typeof window !== 'undefined' && 
    (window.location.protocol === 'capacitor:' || 
     window.location.href.includes('capacitor'));
} catch (e) {
  capacitorIsAvailable = false;
}

/**
 * Hook to detect online/offline status
 * Works for both web and mobile (Capacitor)
 */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // Use browser's navigator.onLine API as default
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    // Set initial state
    setIsOnline(navigator.onLine);

    // Add browser event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

/**
 * Hook to manage offline-aware queries
 * Will use cached data when offline instead of failing
 */
export function useOfflineQuery(
  queryKey: any[],
  queryFn: () => Promise<any>,
  options?: any
) {
  const isOnline = useNetworkStatus();
  const queryClient = useQueryClient();

  return useQuery({
    queryKey,
    queryFn,
    enabled: isOnline, // Disable fetching when offline
    staleTime: 5 * 60 * 1000, // Keep data fresh for 5 minutes
    gcTime: 24 * 60 * 60 * 1000, // Keep in cache for 24 hours
    retry: isOnline ? 3 : 0, // Don't retry when offline
    ...options,
  });
}

/**
 * Hook to sync pending mutations when coming online
 */
export function useOfflineSync() {
  const isOnline = useNetworkStatus();
  const queryClient = useQueryClient();

  const refetch = useCallback(() => {
    if (isOnline) {
      // When coming back online, refetch all queries
      queryClient.refetchQueries();
    }
  }, [isOnline, queryClient]);

  useEffect(() => {
    refetch();
  }, [isOnline, refetch]);

  return isOnline;
}

/**
 * Enhanced query hook that's aware of offline state
 * Useful for displaying UI indicators
 */
export function useOnlineAwareQuery(
  queryKey: any[],
  queryFn: () => Promise<any>,
  options?: any
) {
  const isOnline = useNetworkStatus();
  const query = useOfflineQuery(queryKey, queryFn, options);

  return {
    ...query,
    isOnline,
    isOfflineWithCache: !isOnline && !!query.data,
    isOfflineWithoutCache: !isOnline && !query.data,
  };
}
