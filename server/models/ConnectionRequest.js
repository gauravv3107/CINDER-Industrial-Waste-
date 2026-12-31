/**
 * @module ConnectionRequestModel
 * @description Persistent buyer heat connection requests reviewed (approved/declined) by data center operators.
 */
import mongoose from 'mongoose';

const connectionRequestSchema = new mongoose.Schema(
  {
    exchange: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exchange',
      required: true,
      index: true,
    },
    exchangeSlug: {
      type: String,
      required: true,
    },
    exchangeName: {
      type: String,
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requesterName: {
      type: String,
      required: true,
    },
    requesterEmail: {
      type: String,
      required: true,
    },
    sourceSiteCode: {
      type: String,
      default: 'ASH-01',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'declined'],
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const ConnectionRequest = mongoose.model('ConnectionRequest', connectionRequestSchema);
