/**
 * @module BidModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for marketplace hardware bids with bidder ownership and withdrawal support.
 */
import mongoose from 'mongoose';

const bidSchema = new mongoose.Schema(
  {
    hardware: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hardware',
      required: true,
      index: true,
    },
    listingCode: {
      type: String,
      required: true,
    },
    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bidderName: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: [50, 'Bid amount must be at least $50'],
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [50, 'Total amount must be at least $50'],
    },
    status: {
      type: String,
      enum: ['Leading', 'Outbid', 'Withdrawn'],
      default: 'Leading',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

bidSchema.index({ hardware: 1, createdAt: -1 });

export const Bid = mongoose.model('Bid', bidSchema);
