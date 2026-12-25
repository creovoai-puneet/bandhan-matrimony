import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_FILTERS } from '../data/constants';
import { PersistedState } from '../types';

const STORAGE_KEY = '@bandhan_app_state_v1';

export const EMPTY_STATE: PersistedState = {
  user: null,
  interests: [],
  shortlistedIds: [],
  blockedIds: [],
  reports: [],
  messages: [],
  filters: DEFAULT_FILTERS,
};

/**
 * Local-only persistence layer using AsyncStorage.
 * Designed as an isolated service so it can later be swapped
 * for a free-tier cloud backend (e.g. Supabase / Firebase Spark)
 * without changing UI screens.
 */
export const localStore = {
  async load(): Promise<PersistedState> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_STATE;
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        user: parsed.user ?? null,
        interests: Array.isArray(parsed.interests) ? parsed.interests : [],
        shortlistedIds: Array.isArray(parsed.shortlistedIds)
          ? parsed.shortlistedIds
          : [],
        blockedIds: Array.isArray(parsed.blockedIds) ? parsed.blockedIds : [],
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        filters: {
          ...DEFAULT_FILTERS,
          ...(parsed.filters ?? {}),
        },
      };
    } catch (error) {
      console.warn('Failed to load local state:', error);
      return EMPTY_STATE;
    }
  },

  async save(state: PersistedState): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to save local state:', error);
    }
  },

  async clear(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to clear local state:', error);
    }
  },
};
