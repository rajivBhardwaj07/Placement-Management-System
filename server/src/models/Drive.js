// Drive: a placement drive / job posting with eligibility criteria and rounds.
import mongoose from 'mongoose';

export const JOB_TYPES = ['full_time', 'internship', 'internship_ppo'];
export const DRIVE_STATUS = ['draft', 'open', 'closed', 'completed'];

const roundSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },          // e.g. "Online Test", "Technical 1"
    order: { type: Number, default: 0 },
    mode: { type: String, enum: ['online', 'offline'], default: 'online' },
    schedule: { type: Date },
    venueOrLink: { type: String },
    notes: { type: String },
  },
  { _id: true }
);

const driveSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    title: { type: String, required: true, trim: true },   // e.g. "SDE-1"
    role: { type: String, trim: true },
    description: { type: String, default: '' },
    location: { type: String, trim: true },
    jobType: { type: String, enum: JOB_TYPES, default: 'full_time' },
    ctc: { type: Number, default: 0 },                     // in LPA
    stipend: { type: Number },                             // for internships (k/month)

    // ── Eligibility criteria (enforced server-side) ──
    eligibility: {
      minCgpa: { type: Number, default: 0, min: 0, max: 10 },
      maxBacklogs: { type: Number, default: 0, min: 0 },
      allowedBranches: { type: [String], default: [] },    // empty = all branches
      allowedBatches: { type: [Number], default: [] },     // empty = all batches
      allowPlaced: { type: Boolean, default: false },      // can already-placed apply?
    },

    rounds: { type: [roundSchema], default: [] },
    applicationDeadline: { type: Date, required: true },
    status: { type: String, enum: DRIVE_STATUS, default: 'open' },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

driveSchema.index({ status: 1, applicationDeadline: 1 });
driveSchema.index({ company: 1 });

// Convenience: is the drive currently accepting applications?
driveSchema.virtual('isAcceptingApplications').get(function () {
  return this.status === 'open' && this.applicationDeadline > new Date();
});

driveSchema.set('toJSON', { virtuals: true });
driveSchema.set('toObject', { virtuals: true });

export default mongoose.model('Drive', driveSchema);
