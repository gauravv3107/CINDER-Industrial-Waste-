/**
 * @module ExchangeModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for thermal exchange off-taker sites with GeoJSON 2dsphere spatial indexing.
 */
import mongoose from 'mongoose';

const exchangeSchema = new mongoose.Schema(
  {
    slugId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Facility name is required'],
      trim: true,
      minlength: [2, 'Facility name must be at least 2 characters'],
      maxlength: [120, 'Facility name cannot exceed 120 characters'],
    },
    type: {
      type: String,
      required: [true, 'Facility type is required'],
      trim: true,
    },
    iconType: {
      type: String,
      enum: ['building', 'leaf', 'droplets', 'landmark', 'factory', 'graduation-cap', 'beer', 'hospital'],
      default: 'building',
    },
    city: {
      type: String,
      required: [true, 'City is required'],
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
    heatDemandMW: {
      type: Number,
      required: [true, 'Heat demand (MW) is required'],
      min: [0.05, 'Heat demand must be at least 0.05 MW'],
      max: [50, 'Heat demand cannot exceed 50 MW'],
    },
    inletC: {
      type: Number,
      required: [true, 'Required inlet temperature (°C) is required'],
      min: [20, 'Inlet temperature must be at least 20°C'],
      max: [120, 'Inlet temperature cannot exceed 120°C'],
    },
    offtakeRatePerMWh: {
      type: Number,
      required: [true, 'Offtake rate ($/MWh) is required'],
      min: [1, 'Offtake rate must be at least $1/MWh'],
      max: [500, 'Offtake rate cannot exceed $500/MWh'],
    },
    continuityPct: {
      type: Number,
      min: [10, 'Continuity must be between 10 and 100%'],
      max: [100, 'Continuity must be between 10 and 100%'],
      default: 92,
    },
    continuityDesc: {
      type: String,
      trim: true,
      default: 'Continuous thermal baseload profile',
    },
    operatingProfile: {
      type: String,
      trim: true,
      default: 'Continuous 8,760 h/yr',
    },
    pipeCorridor: {
      type: String,
      required: [true, 'Pipe corridor specification is required'],
      trim: true,
    },
    tags: {
      type: [String],
      default: ['Temperature aligned'],
    },
    summary: {
      type: String,
      trim: true,
      default: '',
    },
    contactPerson: {
      type: String,
      trim: true,
      default: 'Site Operations Director',
    },
    leadTimeWeeks: {
      type: Number,
      min: 1,
      max: 104,
      default: 4,
    },
    flowCapacityLps: {
      type: Number,
      min: 1,
      max: 500,
      default: 25,
    },
    sourceSiteCode: {
      type: String,
      default: 'ASH-01',
      index: true,
    },
    status: {
      type: String,
      enum: ['Delivering', 'Contracting', 'Review', 'Open'],
      default: 'Open',
      index: true,
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
    introRequestsCount: {
      type: Number,
      default: 0,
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

exchangeSchema.index({ location: '2dsphere' });
exchangeSchema.index({ name: 'text', city: 'text', type: 'text' });

export const Exchange = mongoose.model('Exchange', exchangeSchema);
