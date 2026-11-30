import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  subscribeUserActivities,
  subscribeUserExpenses,
  subscribeUserGroups,
  subscribeUserSettlements,
} from '../services/db';
import type { Activity, Expense, Group, Settlement } from '../types';
import { useAuth } from './AuthContext';

interface DataContextValue {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  activities: Activity[];
  loading: boolean;
  dataError: string | null;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading: authLoading } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      setGroups([]);
      setExpenses([]);
      setSettlements([]);
      setActivities([]);
      setLoading(false);
      setDataError(null);
      return;
    }

    setLoading(true);
    setDataError(null);

    let loadedFlags = {
      groups: false,
      expenses: false,
      settlements: false,
      activities: false,
    };

    const checkAllLoaded = () => {
      if (
        loadedFlags.groups &&
        loadedFlags.expenses &&
        loadedFlags.settlements &&
        loadedFlags.activities
      ) {
        setLoading(false);
      }
    };

    const handleErr = (err: unknown) => {
      const msg =
        err instanceof Error && err.message.toLowerCase().includes('offline')
          ? 'Unable to reach the ledger service right now. Check your internet connection and refresh.'
          : 'Unable to load your ledger right now. Please refresh or try again shortly.';
      setDataError(msg);
      setLoading(false);
    };

    const unsubGroups = subscribeUserGroups(
      firebaseUser.uid,
      (data) => {
        setGroups(data);
        setDataError(null);
        loadedFlags.groups = true;
        checkAllLoaded();
      },
      handleErr
    );

    const unsubExpenses = subscribeUserExpenses(
      firebaseUser.uid,
      (data) => {
        setExpenses(data);
        setDataError(null);
        loadedFlags.expenses = true;
        checkAllLoaded();
      },
      handleErr
    );

    const unsubSettlements = subscribeUserSettlements(
      firebaseUser.uid,
      (data) => {
        setSettlements(data);
        setDataError(null);
        loadedFlags.settlements = true;
        checkAllLoaded();
      },
      handleErr
    );

    const unsubActivities = subscribeUserActivities(
      firebaseUser.uid,
      (data) => {
        setActivities(data);
        setDataError(null);
        loadedFlags.activities = true;
        checkAllLoaded();
      },
      handleErr
    );

    return () => {
      unsubGroups();
      unsubExpenses();
      unsubSettlements();
      unsubActivities();
    };
  }, [firebaseUser, authLoading]);

  return (
    <DataContext.Provider
      value={{
        groups,
        expenses,
        settlements,
        activities,
        loading,
        dataError,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useAppData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useAppData must be used within a DataProvider');
  }
  return ctx;
}
