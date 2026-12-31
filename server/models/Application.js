/**
 * @module ApplicationModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for technician job applications linked to seeded jobs.
 */
import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    jobCode: {
      type: String,
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicantName: {
      type: String,
      required: true,
    },
    applicantEmail: {
      type: String,
      required: true,
    },
    referenceId: {
      type: String,
      unique: true,
      required: true,
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    matchPct: {
      type: Number,
      min: 0,
      max: 100,
      default: 80,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['submitted', 'reviewing', 'shortlisted', 'accepted', 'rejected'],
      default: 'submitted',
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

applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

export const Application = mongoose.model('Application', applicationSchema);
