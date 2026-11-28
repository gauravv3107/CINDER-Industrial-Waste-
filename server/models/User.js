/**
 * @module UserModel
 * @author Developer 2 (Backend & Database Engineer)
 * @description Mongoose schema for CINDER users across operator, buyer, and technician roles.
 */
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['operator', 'buyer', 'technician'],
        message: 'Role must be operator, buyer, or technician',
      },
      default: 'buyer',
      index: true,
    },
    organization: {
      type: String,
      trim: true,
      default: 'Northern Virginia Thermal Network',
    },
    title: {
      type: String,
      trim: true,
      default: 'Network Member',
    },
    location: {
      type: String,
      trim: true,
      default: 'Loudoun County, VA',
    },
    skills: {
      type: [String],
      default: [],
    },
    certifications: {
      type: [String],
      default: [],
    },
    resumeFileName: {
      type: String,
      default: '',
    },
    resumeParsedDate: {
      type: String,
      default: '',
    },
    profileStrengthPct: {
      type: Number,
      min: 0,
      max: 100,
      default: 72,
    },
    experienceYears: {
      type: Number,
      min: 0,
      default: 4,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  const parts = (this.name || 'CM').trim().split(/\s+/);
  const initials = parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (this.name || 'CM').slice(0, 2).toUpperCase();

  return {
    id: this._id.toString(),
    name: this.name,
    initials,
    email: this.email,
    role: this.role,
    organization: this.organization,
    title: this.title,
    location: this.location,
    skills: this.skills,
    certifications: this.certifications,
    resumeFileName: this.resumeFileName,
    resumeParsedDate: this.resumeParsedDate,
    profileStrengthPct: this.profileStrengthPct,
    experienceYears: this.experienceYears,
    isDemo: this.isDemo,
  };
};

export const User = mongoose.model('User', userSchema);
