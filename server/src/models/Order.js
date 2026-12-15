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
    orderId: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, index: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, trim: true, lowercase: true, index: true },
    customerPhone: { type: String, default: '', trim: true, index: true },
    shippingAddress: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    pinCode: { type: String, default: '', trim: true },
    country: { type: String, default: 'India' },
    items: { type: [orderItemSchema], required: true },
    quantity: { type: Number, required: true, min: 1 },
    productPrice: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    shippingCharge: { type: Number, required: true },
    shippingFee: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    total: { type: Number, required: true },
    includesFreeColouringBook: { type: Boolean, default: false },
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'manual_upi'],
      default: 'razorpay'
    },
    razorpayOrderId: { type: String, default: '', index: true },
    razorpayPaymentId: { type: String, default: '', index: true },
    paymentId: { type: String, default: '' },
    paymentScreenshotUrl: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'awaiting_manual_verification'],
      default: 'pending',
      index: true
    },
    orderStatus: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending_payment',
      index: true
    },
    status: { type: String, default: 'pending_payment' },
    courierName: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    whatsappNotification: {
      adminNotified: { type: Boolean, default: false },
      adminNotifiedAt: { type: Date },
      adminError: { type: String, default: '' },
      twilioMessageSid: { type: String, default: '' },
      customerNotified: { type: Boolean, default: false },
      shippingNotified: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
