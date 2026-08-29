// Stand-in for expo-notifications. Records scheduling and cancellation so
// tests can assert restore/reset actually touch the OS schedule.
let scheduled: any[] = [];
let cancelCount = 0;

export const SchedulableTriggerInputTypes = { DAILY: 'daily', WEEKLY: 'weekly' };

export async function scheduleNotificationAsync(req: any) {
  scheduled.push(req);
  return 'id-' + scheduled.length;
}
export async function cancelAllScheduledNotificationsAsync() {
  cancelCount += 1;
  scheduled = [];
}
export async function getPermissionsAsync() { return { granted: true, canAskAgain: true, status: 'granted' }; }
export async function requestPermissionsAsync() { return { granted: true, canAskAgain: true, status: 'granted' }; }
export async function setNotificationHandler(_: any) {}
export function setNotificationChannelAsync() { return Promise.resolve(); }
export const AndroidImportance = { DEFAULT: 3, HIGH: 4 };

export function __scheduled() { return scheduled; }
export function __cancelCount() { return cancelCount; }
export function __reset() { scheduled = []; cancelCount = 0; }
