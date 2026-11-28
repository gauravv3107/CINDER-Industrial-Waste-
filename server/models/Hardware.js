/**
 * @module HardwareModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for circular hardware listings with GeoJSON 2dsphere spatial indexing.
 */
import mongoose from 'mongoose';

const hardwareSchema = new mongoose.Schema(
  {
    listingCode: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Equipment title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Enterprise GPUs',
        'AI servers',
        'Liquid cooling rigs',
        'Server chassis',
        'Power units',
      ],
      index: true,
    },
    categorySlug: {
      type: String,
      trim: true,
      default: 'gpus',
    },
    illustration: {
      type: String,
      enum: ['gpu', 'server', 'cdu', 'tank'],
      default: 'gpu',
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      trim: true,
      default: 'Tested · Grade A',
    },
    grade: {
      type: String,
      trim: true,
      default: 'Grade A',
    },
    seller: {
      type: String,
      required: [true, 'Seller name is required'],
      trim: true,
    },
    sellerVerified: {
      type: Boolean,
      default: true,
    },
    locationLabel: {
      type: String,
      required: [true, 'Warehouse location is required'],
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    startingBid: {
      type: Number,
      min: [50, 'Starting bid must be at least $50'],
      default: 1000,
    },
    currentBid: {
      type: Number,
      required: [true, 'Current bid is required'],
      min: [50, 'Current bid must be at least $50'],
    },
    minIncrementPct: {
      type: Number,
      min: 1,
      max: 50,
      default: 2,
    },
    bidsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    unitsAvailable: {
      type: Number,
      required: [true, 'Units available is required'],
      min: [1, 'At least 1 unit must be available'],
      max: [1000, 'Units cannot exceed 1000'],
    },
    belowNewPct: {
      type: Number,
      min: [1, 'Discount must be at least 1%'],
      max: [95, 'Discount cannot exceed 95%'],
      default: 35,
    },
    endsAt: {
      type: Date,
      required: true,
      index: true,
    },
    specs: {
      type: [String],
      default: ['Enterprise Grade'],
    },
    testReport: {
      id: { type: String, default: 'TR-QA-100' },
      date: { type: String, default: '02 Nov 2026' },
      certifiedBy: { type: String, default: 'Silicon Lifecycle Labs' },
      thermalDeltaT: { type: String, default: 'Δ1.8°C Normal' },
      leakageRate: { type: String, default: 'Nominal' },
      benchScore: { type: String, default: '99.5% Spec Compliance' },
      burnInHours: { type: Number, default: 48 },
    },
    status: {
      type: String,
      enum: ['active', 'closed'],
      default: 'active',
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

hardwareSchema.index({ location: '2dsphere' });
hardwareSchema.index({ title: 'text', seller: 'text', listingCode: 'text' });

export const Hardware = mongoose.model('Hardware', hardwareSchema);
