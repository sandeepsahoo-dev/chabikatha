import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, trim: true, lowercase: true },
    shippingAddress: { type: String, default: '' },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    shippingFee: { type: Number, required: true },
    total: { type: Number, required: true },
    includesFreeColouringBook: { type: Boolean, default: false },
    paymentId: { type: String, default: '' },
    razorpayOrderId: { type: String, default: '' },
    paymentStatus: { type: String, default: 'pending' },
    status: { type: String, default: 'Pre-Order Confirmed' }
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
