// Web build: no local reminders in the browser. The settings screen shows a note instead.

export type ReminderSyncResult = 'scheduled' | 'off' | 'denied' | 'error' | 'web';

export async function syncReminder(
  _enabled: boolean,
  _hour: number,
  _minute: number,
  _text: { title: string; body: string },
): Promise<ReminderSyncResult> {
  return 'web';
}
