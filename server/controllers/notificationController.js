/**
 * @module NotificationController
 * @author Developer 2 (Backend & Database Engineer)
 * @description Retrieves and updates read status of CINDER network notifications.
 */
import { Notification } from '../models/Notification.js';

export async function listNotifications(_req, res, next) {
  try {
    const items = await Notification.find().sort({ createdAt: -1 }).limit(30).lean();
    return res.status(200).json({
      notifications: items.map((n) => ({
        id: n.slugId || n._id.toString(),
        _id: n._id.toString(),
        title: n.title,
        message: n.message,
        timeAgo: n.timeAgo,
        read: n.read,
        type: n.type,
        route: n.route,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    const notif = await Notification.findOneAndUpdate(
      { $or: [{ slugId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])] },
      { $set: { read: true } },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found.' });
    }
    return res.status(200).json({ notification: notif });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(_req, res, next) {
  try {
    await Notification.updateMany({}, { $set: { read: true } });
    return res.status(200).json({ success: true });
  } catch (err) {
    return next(err);
  }
}
