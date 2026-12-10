import mongoose from 'mongoose';

const secretClubMemberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    memberCode: { type: String, required: true }
  },
  { timestamps: true }
);

export default mongoose.model('SecretClubMember', secretClubMemberSchema);
