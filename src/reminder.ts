import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';

// Daily reminder on the device through expo-notifications. The web build uses reminder.web.ts.

export type ReminderSyncResult = 'scheduled' | 'off' | 'denied' | 'error' | 'web';

const REMINDER_DATA = 'daily-reminder';

/** Schedules or removes the one daily reminder. Safe to call on every settings change. */
export async function syncReminder(
  enabled: boolean,
  hour: number,
  minute: number,
  text: { title: string; body: string },
): Promise<ReminderSyncResult> {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    for (const p of pending) {
      if ((p.content.data as { kind?: string } | null)?.kind === REMINDER_DATA) {
        await Notifications.cancelScheduledNotificationAsync(p.identifier);
      }
    }
    if (!enabled) return 'off';
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminder', {
        name: 'ZeroToBar',
        importance: AndroidImportance.DEFAULT,
      });
    }
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return 'denied';
    await Notifications.scheduleNotificationAsync({
      content: { title: text.title, body: text.body, data: { kind: REMINDER_DATA } },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        ...(Platform.OS === 'android' ? { channelId: 'reminder' } : {}),
      },
    });
    return 'scheduled';
  } catch {
    return 'error';
  }
}
