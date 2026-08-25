import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { UserProfile } from '../types';
import { getProfile, saveProfile as persistProfile } from '../storage/profileRepo';

interface AppDataContextValue {
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  setProfile: (p: UserProfile) => Promise<void>;
  // Bump this to force screens (Home, Diary) to re-read from storage after a
  // log/delete action elsewhere -- simple app-wide invalidation counter.
  dataVersion: number;
  bumpDataVersion: () => void;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataVersion, setDataVersion] = useState(0);

  const refreshProfile = useCallback(async () => {
    const p = await getProfile();
    setProfileState(p);
  }, []);

  useEffect(() => {
    (async () => {
      await refreshProfile();
      setLoading(false);
    })();
  }, [refreshProfile]);

  const setProfile = useCallback(async (p: UserProfile) => {
    await persistProfile(p);
    setProfileState(p);
  }, []);

  const bumpDataVersion = useCallback(() => setDataVersion((v) => v + 1), []);

  return (
    <AppDataContext.Provider
      value={{ profile, loading, refreshProfile, setProfile, dataVersion, bumpDataVersion }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
