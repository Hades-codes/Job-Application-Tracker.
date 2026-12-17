import mongoose from 'mongoose';

export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];

export const APPLICATION_STATUSES = [
  'Applied',
  'Interview',
  'Selected',
  'Rejected',
  'Offer Received',
];

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const isValidEmail = (value) => {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
};

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    position: {
      type: String,
      required: [true, 'Job position is required'],
      trim: true,
      maxlength: [120, 'Job position cannot exceed 120 characters'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    jobType: {
      type: String,
      enum: {
        values: JOB_TYPES,
        message: `Job type must be one of: ${JOB_TYPES.join(', ')}`,
      },
      default: 'Full-time',
    },
    status: {
      type: String,
      required: [true, 'Application status is required'],
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
      },
      default: 'Applied',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: isValidHttpUrl,
        message: 'Please provide a valid HTTP or HTTPS job posting URL',
      },
    },
    recruiterName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'Recruiter name cannot exceed 100 characters'],
    },
    recruiterEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      validate: {
        validator: isValidEmail,
        message: 'Please provide a valid recruiter email address',
      },
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Notes cannot exceed 2000 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for search, filtering, and sorting
applicationSchema.index({ status: 1, appliedDate: -1 });
applicationSchema.index({ jobType: 1 });
applicationSchema.index({ interviewDate: 1 });
applicationSchema.index({ company: 1, position: 1 });

const Application = mongoose.model('Application', applicationSchema);

export default Application;
