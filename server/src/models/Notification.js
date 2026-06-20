// In-app notification for a single user.
import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'drive_eligible',
  'status_change',
  'deadline_reminder',
  'announcement',
  'generic',
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, default: 'generic' },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    link: { type: String },                 // client route to deep-link to
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
