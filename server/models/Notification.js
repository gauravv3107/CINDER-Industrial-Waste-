/**
 * @module NotificationModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for CINDER network alerts and user notifications.
 */
import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    slugId: {
      type: String,
      sparse: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    timeAgo: {
      type: String,
      default: 'Just now',
    },
    read: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ['bid', 'match', 'pipeline', 'job', 'carbon'],
      default: 'match',
    },
    route: {
      type: String,
      default: '/',
    },
  },
  {
    timestamps: true,
  }
);

export const Notification = mongoose.model('Notification', notificationSchema);
