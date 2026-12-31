/**
 * @module JobModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for seeded green infrastructure technician contracts (read & apply only).
 */
import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    jobCode: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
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
        type: [Number],
        required: true,
      },
    },
    category: {
      type: String,
      required: true,
      enum: ['HVAC', 'Thermal piping', 'Commissioning', 'Electrical', 'Controls'],
      index: true,
    },
    contractType: {
      type: String,
      enum: ['Contract', 'Full-time'],
      default: 'Contract',
    },
    urgent: {
      type: Boolean,
      default: false,
    },
    rateMin: {
      type: Number,
      required: true,
      min: 20,
    },
    rateMax: {
      type: Number,
      required: true,
      min: 20,
    },
    durationWeeks: {
      type: Number,
      default: 16,
    },
    hoursPerWeek: {
      type: Number,
      default: 40,
    },
    postedAgo: {
      type: String,
      default: '3d ago',
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    preferredSkills: {
      type: [String],
      default: [],
    },
    skillNotice: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      required: true,
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['open', 'filled'],
      default: 'open',
      index: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ location: '2dsphere' });

export const Job = mongoose.model('Job', jobSchema);
