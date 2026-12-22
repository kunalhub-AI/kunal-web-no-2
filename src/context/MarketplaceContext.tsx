import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../lib/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import type { Property } from '../types';

const COMPARE_KEY = 'aurelia_compare_ids';
const RECENT_VIEWED_KEY = 'aurelia_recent_viewed';
const RECENT_SEARCHES_KEY = 'aurelia_recent_searches';

interface MarketplaceContextValue {
  compareIds: number[];
  toggleCompare: (property: Property) => void;
  clearCompare: () => void;
  savedIds: number[];
  toggleSaveProperty: (property: Property) => Promise<void>;
  recentViewedIds: number[];
  recordViewed: (propertyId: number) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  bookingPercentage: number;
  refreshSettings: () => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { notify } = useToast();

  const [compareIds, setCompareIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentViewedIds, setRecentViewedIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_VIEWED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [savedIds, setSavedIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('aurelia_saved_local') || '[]');
    } catch {
      return [];
    }
  });

  const [bookingPercentage, setBookingPercentage] = useState<number>(10);

  const refreshSettings = useCallback(() => {
    apiRequest<{ booking_percentage: number }>('/api/settings/public')
      .then((res) => {
        if (res.booking_percentage) setBookingPercentage(res.booking_percentage);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  // Sync saved property IDs from backend when user logs in
  useEffect(() => {
    if (!user) return;
    apiRequest<{ savedProperties: Property[] }>('/api/customer/overview')
      .then((res) => {
        setSavedIds(res.savedProperties.map((p) => p.id));
      })
      .catch(() => {});
  }, [user]);

  const toggleCompare = useCallback(
    (property: Property) => {
      setCompareIds((prev) => {
        let next: number[];
        if (prev.includes(property.id)) {
          next = prev.filter((id) => id !== property.id);
          notify('Removed from Compare', `${property.title} removed from comparison.`, 'info');
        } else {
          if (prev.length >= 4) {
            notify('Compare Limit Reached', 'You can compare up to 4 properties side-by-side.', 'info');
            return prev;
          }
          next = [...prev, property.id];
          notify('Added to Compare', `${property.title} added (${next.length}/4).`, 'success');
        }
        try {
          localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [notify]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    try {
      localStorage.setItem(COMPARE_KEY, '[]');
    } catch {
      // ignore
    }
  }, []);

  const toggleSaveProperty = useCallback(
    async (property: Property) => {
      if (user) {
        try {
          const res = await apiRequest<{ saved: boolean }>(`/api/customer/saved/${property.id}`, {
            method: 'POST',
          });
          setSavedIds((prev) =>
            res.saved ? Array.from(new Set([...prev, property.id])) : prev.filter((id) => id !== property.id)
          );
          notify(
            res.saved ? 'Property Shortlisted' : 'Removed from Shortlist',
            res.saved
              ? `${property.title} saved to your customer account.`
              : `${property.title} removed from saved properties.`,
            res.saved ? 'success' : 'info'
          );
          return;
        } catch (err) {
          notify('Save Failed', (err as Error).message, 'error');
          return;
        }
      }

      // Local shortlist for guests before login
      setSavedIds((prev) => {
        const exists = prev.includes(property.id);
        const next = exists ? prev.filter((id) => id !== property.id) : [...prev, property.id];
        try {
          localStorage.setItem('aurelia_saved_local', JSON.stringify(next));
        } catch {
          // ignore
        }
        notify(
          exists ? 'Removed from Shortlist' : 'Property Shortlisted',
          exists
            ? `${property.title} removed.`
            : `${property.title} saved locally. Sign in to sync across devices.`,
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [user, notify]
  );

  const recordViewed = useCallback((propertyId: number) => {
    setRecentViewedIds((prev) => {
      const next = [propertyId, ...prev.filter((id) => id !== propertyId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <MarketplaceContext.Provider
      value={{
        compareIds,
        toggleCompare,
        clearCompare,
        savedIds,
        toggleSaveProperty,
        recentViewedIds,
        recordViewed,
        recentSearches,
        addRecentSearch,
        bookingPercentage,
        refreshSettings,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
