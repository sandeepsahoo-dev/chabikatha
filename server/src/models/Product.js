import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    badge: { type: String, default: '' },
    image: { type: String, required: true },
    description: { type: String, required: true },
    stock: { type: Number, default: 200 },
    category: { type: String, default: 'calendar' }
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
