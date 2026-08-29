import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { readObject, writeObject } from '../storage/db';
import { STORAGE_KEYS } from '../storage/keys';
import { ReminderSettings } from '../types';

// Local scheduled notifications only -- there's no push server anywhere in
// this app, so nothing here ever touches the network. Everything is set up
// through expo-notifications and lives entirely on the device.

// Foreground notifications don't show by default; this tells the OS to
// actually present them (banner + show up in the notification list) while
// the app is open, instead of silently swallowing them.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const ANDROID_CHANNEL_ID = 'reminders';

const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  waterEnabled: false,
  waterTimes: ['10:00', '14:00', '18:00'],
  mealRemindersEnabled: false,
  mealTimes: ['08:00', '13:00', '19:00'],
  workoutReminderEnabled: false,
  workoutReminderTime: '18:00',
  workoutReminderDays: [1, 2, 3, 4, 5],
};

// Requests notification permission if not already granted, setting up the
// Android notification channel along the way (channels have to exist before
// you can schedule anything against them, and creating one is a no-op if it
// already exists). Returns whether we're actually allowed to notify.
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function getReminderSettings(): Promise<ReminderSettings> {
  const saved = await readObject<ReminderSettings>(STORAGE_KEYS.reminderSettings);
  return saved ?? DEFAULT_REMINDER_SETTINGS;
}

// Persists the settings and rebuilds the entire notification schedule from
// scratch so it always matches what's saved -- simpler and less error-prone
// than trying to diff the old schedule against the new one.
export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await writeObject(STORAGE_KEYS.reminderSettings, settings);
  await rescheduleAll(settings);
}

/**
 * Cancels every scheduled reminder.
 *
 * Scheduled notifications are OS state, not app storage, so clearing
 * AsyncStorage leaves them queued -- an app the user just wiped would carry
 * on nagging them about water for weeks.
 */
export async function cancelAllReminders(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    console.warn('[notifications] failed to cancel scheduled reminders', err);
  }
}

/**
 * Rebuilds the OS schedule from whatever settings are currently stored.
 *
 * Needed after a restore: the settings come back via AsyncStorage, but the
 * notifications they describe were never scheduled on this device.
 */
export async function rescheduleFromStoredSettings(): Promise<void> {
  try {
    await rescheduleAll(await getReminderSettings());
  } catch (err) {
    console.warn('[notifications] failed to reschedule after restore', err);
  }
}

function parseTime(hhmm: string): { hour: number; minute: number } {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  return { hour: Number.isFinite(h) ? h : 0, minute: Number.isFinite(m) ? m : 0 };
}

async function scheduleDaily(hhmm: string, title: string, body: string): Promise<void> {
  const { hour, minute } = parseTime(hhmm);
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// expo-notifications weekday numbering is 1-7 with 1 = Sunday; our stored
// ReminderSettings use the more common JS Date convention of 0-6 with
// 0 = Sunday, so this needs a +1 shift going in.
async function scheduleWeekly(
  weekday0to6: number,
  hhmm: string,
  title: string,
  body: string
): Promise<void> {
  const { hour, minute } = parseTime(hhmm);
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: weekday0to6 + 1,
      hour,
      minute,
    },
  });
}

async function rescheduleAll(settings: ReminderSettings): Promise<void> {
  // Wipe everything first -- PulseFit doesn't schedule anything else, so
  // this is safe and keeps us from having to track individual notification
  // ids just to cancel stale ones.
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (settings.waterEnabled) {
    for (const time of settings.waterTimes) {
      await scheduleDaily(time, 'Hydration reminder', 'Time for a glass of water.');
    }
  }

  if (settings.mealRemindersEnabled) {
    for (const time of settings.mealTimes) {
      await scheduleDaily(time, 'Meal reminder', 'Don’t forget to log your meal.');
    }
  }

  if (settings.workoutReminderEnabled) {
    for (const day of settings.workoutReminderDays) {
      await scheduleWeekly(
        day,
        settings.workoutReminderTime,
        'Workout reminder',
        'Time for your scheduled workout.'
      );
    }
  }
}
