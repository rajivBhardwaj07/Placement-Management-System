// StudentProfile: academics + skills + resume. Owned/edited by the student.
import mongoose from 'mongoose';

export const PLACEMENT_STATUS = ['unplaced', 'placed', 'opted_out'];

const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    rollNumber: { type: String, trim: true },
    phone: { type: String, trim: true },
    branch: { type: String, trim: true },          // e.g. CSE, ECE
    batch: { type: Number },                        // graduation year, e.g. 2026
    cgpa: { type: Number, min: 0, max: 10, default: 0 },
    activeBacklogs: { type: Number, min: 0, default: 0 },
    skills: { type: [String], default: [] },

    links: {
      github: { type: String, trim: true },
      linkedin: { type: String, trim: true },
      portfolio: { type: String, trim: true },
    },

    resumeUrl: { type: String },                    // storage path/URL
    resumeText: { type: String, select: false },    // extracted via pdf-parse (for AI)

    placementStatus: { type: String, enum: PLACEMENT_STATUS, default: 'unplaced' },
    placedAt: {
      company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
      drive: { type: mongoose.Schema.Types.ObjectId, ref: 'Drive' },
      ctc: Number,
      date: Date,
    },

    // ── AI-derived, cached so we never recompute on every view ──
    parsedResume: {
      type: mongoose.Schema.Types.Mixed, // { skills, education, projects, experience, ... }
      default: null,
    },
    resumeScore: {
      score: { type: Number, min: 0, max: 100 },
      feedback: mongoose.Schema.Types.Mixed,
      targetRole: String,
      generatedAt: Date,
    },
  },
  { timestamps: true }
);

studentProfileSchema.index({ branch: 1, batch: 1 });
studentProfileSchema.index({ placementStatus: 1 });

export default mongoose.model('StudentProfile', studentProfileSchema);
