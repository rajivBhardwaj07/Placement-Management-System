// User: authentication identity + role. Profile data lives in StudentProfile / Company.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export const ROLES = ['admin', 'student', 'company'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },

    // Role-specific profile references (one set per role).
    studentProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile' },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },

    isActive: { type: Boolean, default: true },

    // Password reset (forgot/reset flow).
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

// Hash password whenever a plain password is set via the virtual `password`.
userSchema.virtual('password').set(function (plain) {
  this._plainPassword = plain;
});

// Hash on validate (runs before save) so the required passwordHash is present
// at validation time when a plain password was provided via the virtual.
userSchema.pre('validate', async function (next) {
  if (!this._plainPassword) return next();
  this.passwordHash = await bcrypt.hash(this._plainPassword, 10);
  this._plainPassword = undefined;
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Returns the raw reset token (emailed) and stores only its hash.
userSchema.methods.createResetToken = function () {
  const raw = crypto.randomBytes(32).toString('hex');
  this.resetTokenHash = crypto.createHash('sha256').update(raw).digest('hex');
  this.resetTokenExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  return raw;
};

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.resetTokenHash;
    delete ret.resetTokenExpires;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
