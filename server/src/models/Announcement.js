// Announcement: global or targeted (by batch/branch) message from the TPO.
import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },

    // Targeting: empty arrays = everyone (all students).
    targetBranches: { type: [String], default: [] },
    targetBatches: { type: [Number], default: [] },
    pinned: { type: Boolean, default: false },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

announcementSchema.index({ createdAt: -1 });

export default mongoose.model('Announcement', announcementSchema);
