import React, { createContext, useContext, useEffect, useState } from 'react';
import { formatUserFacingError } from '../lib/errors';
import {
  subscribeUserActivities,
  subscribeUserExpenses,
  subscribeUserGroups,
  subscribeUserSettlements,
} from '../services/db';
import type { Activity, Expense, Group, Settlement } from '../types';
import { useAuth } from './AuthContext';

type StreamKey = 'groups' | 'expenses' | 'settlements' | 'activities';

interface DataContextValue {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  activities: Activity[];
  loading: boolean;
  dataError: string | null;
}

const DataContext = createContext<DataContextValue | null>(null);

const EMPTY_ERRORS: Record<StreamKey, string | null> = {
  groups: null,
  expenses: null,
  settlements: null,
  activities: null,
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading: authLoading } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [streamErrors, setStreamErrors] = useState<Record<StreamKey, string | null>>(EMPTY_ERRORS);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      setGroups([]);
      setExpenses([]);
      setSettlements([]);
      setActivities([]);
      setLoading(false);
      setStreamErrors(EMPTY_ERRORS);
      return;
    }

    setLoading(true);
    setStreamErrors(EMPTY_ERRORS);

    const loadedFlags: Record<StreamKey, boolean> = {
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

    const clearStreamError = (key: StreamKey) => {
      setStreamErrors((prev) => (prev[key] === null ? prev : { ...prev, [key]: null }));
    };

    const setStreamError = (key: StreamKey, err: unknown) => {
      const message = formatUserFacingError(
        err,
        'Unable to load your ledger right now. Please refresh or try again shortly.'
      );
      setStreamErrors((prev) => ({ ...prev, [key]: message }));
      loadedFlags[key] = true;
      setLoading(false);
    };

    const unsubGroups = subscribeUserGroups(
      firebaseUser.uid,
      (data) => {
        setGroups(data);
        clearStreamError('groups');
        loadedFlags.groups = true;
        checkAllLoaded();
      },
      (err) => setStreamError('groups', err)
    );

    const unsubExpenses = subscribeUserExpenses(
      firebaseUser.uid,
      (data) => {
        setExpenses(data);
        clearStreamError('expenses');
        loadedFlags.expenses = true;
        checkAllLoaded();
      },
      (err) => setStreamError('expenses', err)
    );

    const unsubSettlements = subscribeUserSettlements(
      firebaseUser.uid,
      (data) => {
        setSettlements(data);
        clearStreamError('settlements');
        loadedFlags.settlements = true;
        checkAllLoaded();
      },
      (err) => setStreamError('settlements', err)
    );

    const unsubActivities = subscribeUserActivities(
      firebaseUser.uid,
      (data) => {
        setActivities(data);
        clearStreamError('activities');
        loadedFlags.activities = true;
        checkAllLoaded();
      },
      (err) => setStreamError('activities', err)
    );

    return () => {
      unsubGroups();
      unsubExpenses();
      unsubSettlements();
      unsubActivities();
    };
  }, [firebaseUser, authLoading]);

  const dataError =
    streamErrors.groups ||
    streamErrors.expenses ||
    streamErrors.settlements ||
    streamErrors.activities ||
    null;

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
