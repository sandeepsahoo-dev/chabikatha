import mongoose from 'mongoose';

const waitlistEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    notifyOnLaunch: { type: Boolean, default: true },
    preference: {
      type: String,
      enum: ['15-smol', '30-40-full'],
      required: true
    }
  },
  { timestamps: true }
);

export default mongoose.model('WaitlistEntry', waitlistEntrySchema);
