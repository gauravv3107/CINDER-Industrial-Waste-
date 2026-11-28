/**
 * @module NotificationService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description REST service for network alert notifications.
 */
import { http, MOCK_FALLBACK_ENABLED } from '../api/http';
import { INITIAL_NOTIFICATIONS } from '../data/notifications';

export async function getNotifications() {
  try {
    return await http.get('/notifications', { skipAuthRedirect: true });
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      return { notifications: INITIAL_NOTIFICATIONS };
    }
    throw err;
  }
}

export async function markNotificationAsRead(id) {
  return http.patch(`/notifications/${encodeURIComponent(id)}/read`, {}, { skipAuthRedirect: true });
}

export async function markAllNotificationsAsRead() {
  return http.patch('/notifications/read-all', {}, { skipAuthRedirect: true });
}
