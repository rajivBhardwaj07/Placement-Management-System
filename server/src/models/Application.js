// Application: a student's application to a drive. One per {student, drive}.
import mongoose from 'mongoose';

export const APPLICATION_STATUS = [
  'applied',
  'shortlisted',
  'interview',
  'selected',
  'rejected',
];

const roundResultSchema = new mongoose.Schema(
  {
    round: { type: mongoose.Schema.Types.ObjectId },     // refs Drive.rounds._id
    roundName: { type: String },
    result: { type: String, enum: ['pending', 'pass', 'fail'], default: 'pending' },
    feedback: { type: String },
    evaluatedAt: { type: Date },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    drive: { type: mongoose.Schema.Types.ObjectId, ref: 'Drive', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },

    status: { type: String, enum: APPLICATION_STATUS, default: 'applied' },
    statusHistory: [
      {
        status: { type: String, enum: APPLICATION_STATUS },
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String,
      },
    ],

    roundResults: { type: [roundResultSchema], default: [] },

    // ── AI-derived, cached ──
    aiMatchScore: { type: Number, min: 0, max: 100 },     // applicant-vs-JD score
    aiSummary: { type: String },                          // rationale for ranking
    aiRankedAt: { type: Date },
  },
  { timestamps: true }
);

// One application per student per drive.
applicationSchema.index({ student: 1, drive: 1 }, { unique: true });
applicationSchema.index({ drive: 1, status: 1 });
applicationSchema.index({ company: 1 });

export default mongoose.model('Application', applicationSchema);
