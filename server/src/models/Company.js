// Company / Recruiter organization. Linked to a User (role=company) for self-service.
import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    website: { type: String, trim: true },
    sectors: { type: [String], default: [] },       // e.g. ['IT', 'Fintech']
    logoUrl: { type: String },
    hrName: { type: String, trim: true },
    hrEmail: { type: String, trim: true, lowercase: true },
    hrPhone: { type: String, trim: true },

    // The recruiter user account managing this company (null if TPO-managed).
    managedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

companySchema.index({ name: 1 });

export default mongoose.model('Company', companySchema);
