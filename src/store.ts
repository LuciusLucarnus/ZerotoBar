import AsyncStorage from '@react-native-async-storage/async-storage';

import { EMPTY_STATE, hydrate } from './hydrate';
import type { AppState } from './types';

export const STORAGE_KEY = 'zerotobar.state.v1';

// Re-exported so existing imports keep working. The pure migration lives in hydrate.ts.
export { EMPTY_STATE, hydrate };

export async function loadState(): Promise<AppState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return hydrate(JSON.parse(raw));
  } catch {
    // Corrupt or unreadable storage: start fresh instead of crashing.
    return null;
  }
}

export async function saveState(state: AppState): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
