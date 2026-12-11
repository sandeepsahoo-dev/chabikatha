import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    author: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    clientToken: { type: String, default: '' }
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    discountPrice: { type: Number, default: 0 },
    badge: { type: String, default: 'pre-order' },
    image: { type: String, required: true },
    imagePublicId: { type: String, default: '' },
    previewImages: { type: [String], default: [] },
    previewImagePublicIds: { type: [String], default: [] },
    description: { type: String, required: true },
    stock: { type: Number, default: 200, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
    category: { type: String, default: 'calendar' },
    status: { type: String, enum: ['Active', 'Out of Stock'], default: 'Active' },
    isDeleted: { type: Boolean, default: false },
    reviews: { type: [reviewSchema], default: [] }
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
