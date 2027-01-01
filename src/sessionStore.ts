import AsyncStorage from '@react-native-async-storage/async-storage';

import { cleanRunningSession } from './logic';
import type { RunningSession } from './types';

export const SESSION_KEY = 'zerotobar.session.v1';

export async function loadRunningSession(): Promise<RunningSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return cleanRunningSession(JSON.parse(raw), Date.now());
  } catch {
    // Corrupt or unreadable session: ignore it instead of crashing.
    return null;
  }
}

export async function saveRunningSession(session: RunningSession): Promise<void> {
  try {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // The running session keeps working in memory even when the device storage is full.
  }
}

export async function clearRunningSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing to clear.
  }
}
