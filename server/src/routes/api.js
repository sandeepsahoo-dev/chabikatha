import crypto from 'node:crypto';
import { Router } from 'express';
import Razorpay from 'razorpay';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import {
  addProductReview,
  addWaitlistEntry,
  computeOrderStats,
  createContactMessage,
  createOrder,
  createProduct,
  deleteProduct,
  deleteProductReview,
  findOrdersByEmail,
  findUserByEmail,
  getOrderByIdOrOrderId,
  getOrderByOrderId,
  getProductBySlug,
  getWaitlistStats,
  isMongoActive,
  joinSecretClub,
  listAllOrders,
  listProducts,
  markOrderManualUpi,
  markOrderPaid,
  markOrderPaymentFailed,
  registerManualUser,
  setOrderRazorpayId,
  trackOrder,
  updateOrderStatusAndShipping,
  updateProduct,
  updateProductReview,
  updateWhatsAppStatus,
  upsertGoogleUser
} from '../store.js';
import { notifyCustomerShipping } from '../services/whatsapp.js';
import { sendOrderNotification } from '../services/twilioService.js';
import { uploadImageToCloudinary, uploadScreenshotToCloudinary, validateScreenshotDataUrl } from '../services/cloudinary.js';

const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'Sandeep2274';
const JWT_SECRET = process.env.JWT_SECRET || 'chhabikatha_dev_jwt_secret_change_in_prod';

function getAuthUser(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const code = req.headers['x-admin-passcode'];
  if (code !== ADMIN_PASSCODE) {
    return res.status(401).json({ error: 'Invalid admin passcode.' });
  }
  next();
}

const router = Router();

router.get('/health', async (_req, res) => {
  const waitlist = await getWaitlistStats();
  res.json({
    ok: true,
    dbMode: isMongoActive() ? 'mongodb' : 'local-json-fallback',
    waitlistCount: waitlist.count
  });
});

router.get('/products', async (_req, res, next) => {
  try {
    const products = await listProducts();
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await getProductBySlug(req.params.slug);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.post('/products/:slug/reviews', async (req, res, next) => {
  try {
    const { author, rating, comment, clientToken } = req.body || {};
    if (!author || !comment) {
      return res.status(400).json({ error: 'Author and review comment are required.' });
    }
    const product = await addProductReview(req.params.slug, { author, rating, comment, clientToken });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:slug/reviews/:reviewId', async (req, res, next) => {
  try {
    const { rating, comment, clientToken } = req.body || {};
    const isAdmin = req.headers['x-admin-passcode'] === ADMIN_PASSCODE;
    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Review comment cannot be empty.' });
    }
    const result = await updateProductReview(req.params.slug, req.params.reviewId, {
      rating,
      comment,
      clientToken,
      isAdmin
    });
    if (result === null) return res.status(404).json({ error: 'Product not found.' });
    if (result === 'NOT_FOUND') return res.status(404).json({ error: 'Review not found.' });
    if (result === 'FORBIDDEN') return res.status(403).json({ error: 'You can only edit your own review.' });
    res.json({ product: result });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:slug/reviews/:reviewId', async (req, res, next) => {
  try {
    const clientToken = req.body?.clientToken || req.query?.clientToken || '';
    const isAdmin = req.headers['x-admin-passcode'] === ADMIN_PASSCODE;
    const result = await deleteProductReview(req.params.slug, req.params.reviewId, {
      clientToken,
      isAdmin
    });
    if (result === null) return res.status(404).json({ error: 'Product not found.' });
    if (result === 'NOT_FOUND') return res.status(404).json({ error: 'Review not found.' });
    if (result === 'FORBIDDEN') return res.status(403).json({ error: 'You can only delete your own review.' });
    res.json({ product: result });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/login', (req, res) => {
  const { passcode } = req.body || {};
  if (passcode !== ADMIN_PASSCODE) {
    return res.status(401).json({ error: 'Incorrect passcode. Access denied.' });
  }
  res.json({ ok: true });
});

async function processProductImages(body) {
  const payload = { ...body };
  if (typeof payload.image === 'string' && payload.image.startsWith('data:image/')) {
    const uploaded = await uploadImageToCloudinary(payload.image, 'chhabikatha_products');
    payload.image = uploaded.url;
    payload.imagePublicId = uploaded.publicId;
  }
  if (Array.isArray(payload.previewImages)) {
    const urls = [];
    const publicIds = [];
    for (const img of payload.previewImages) {
      if (typeof img === 'string' && img.startsWith('data:image/')) {
        const uploaded = await uploadImageToCloudinary(img, 'chhabikatha_products/previews');
        urls.push(uploaded.url);
        publicIds.push(uploaded.publicId);
      } else if (typeof img === 'string' && img.trim()) {
        urls.push(img);
      }
    }
    payload.previewImages = urls;
    payload.previewImagePublicIds = publicIds;
  }
  return payload;
}

router.post('/admin/products', requireAdmin, async (req, res, next) => {
  try {
    const { title, price, description } = req.body || {};
    if (!title || price === undefined || !description) {
      return res.status(400).json({ error: 'Title, price, and description are required.' });
    }
    const processed = await processProductImages(req.body);
    const product = await createProduct(processed);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/products/:slug', requireAdmin, async (req, res, next) => {
  try {
    const processed = await processProductImages(req.body || {});
    const product = await updateProduct(req.params.slug, processed);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/products/:slug', requireAdmin, async (req, res, next) => {
  try {
    const deleted = await deleteProduct(req.params.slug);
    if (!deleted) return res.status(404).json({ error: 'Product not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/waitlist', async (req, res, next) => {
  try {
    const { name, email, notifyOnLaunch, preference } = req.body || {};
    if (!name || !email || !['15-smol', '30-40-full'].includes(preference)) {
      return res.status(400).json({
        error: 'Please provide your name, valid email, and colouring book preference.'
      });
    }
    const entry = await addWaitlistEntry({ name, email, notifyOnLaunch, preference });
    res.status(201).json({
      message: `Thanks ${entry.name}! You're on the colouring book waitlist.`,
      entry
    });
  } catch (err) {
    next(err);
  }
});

router.post('/orders', async (req, res, next) => {
  try {
    const { customerName, customerEmail, shippingAddress, items } = req.body || {};
    if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: 'Please provide your name, email, and at least one item.'
      });
    }
    const order = await createOrder({ customerName, customerEmail, shippingAddress, items });
    res.status(201).json({ order });
  } catch (err) {
    if (err.message?.startsWith('Unknown product')) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

router.get('/orders/lookup', async (req, res, next) => {
  try {
    const email = String(req.query.email || '').trim();
    if (!email) {
      return res.status(400).json({ error: 'Email query parameter is required.' });
    }
    const orders = await findOrdersByEmail(email);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', async (req, res, next) => {
  try {
    const { name, email, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    const saved = await createContactMessage({ name, email, message });
    res.status(201).json({
      message: 'Message received! We will reply from chhabikatha@gmail.com.',
      saved
    });
  } catch (err) {
    next(err);
  }
});

router.post('/secret-club', async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ error: 'Email is required to join the Secret Club.' });
    }
    const member = await joinSecretClub(email);
    res.status(201).json({
      message: `Welcome to the Secret Club! Your passcode is ${member.memberCode}.`,
      member
    });
  } catch (err) {
    next(err);
  }
});

async function triggerAdminWhatsAppOnce(order) {
  if (!order || order.whatsappNotification?.adminNotified) return;
  const result = await sendOrderNotification(order);
  await updateWhatsAppStatus(order.orderId, {
    adminNotified: result.sent,
    ...(result.sent ? { adminNotifiedAt: new Date().toISOString() } : {}),
    ...(result.sid ? { twilioMessageSid: result.sid } : {}),
    adminError: result.error || ''
  });
}

// 1. Order Creation (pending_payment)
router.post('/orders', async (req, res, next) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      state,
      pinCode,
      country,
      items,
      paymentMethod,
      idempotencyKey
    } = req.body || {};

    if (!customerName?.trim() || !customerEmail?.trim() || !customerPhone?.trim()) {
      return res.status(400).json({ error: 'Customer name, email, and phone number are required.' });
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
    }
    if (!shippingAddress?.trim() || !city?.trim() || !state?.trim() || !pinCode?.trim()) {
      return res.status(400).json({ error: 'Full address, city, state, and PIN code are required.' });
    }
    if (!/^\d{6}$/.test(pinCode.trim())) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit PIN code.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one product item is required.' });
    }

    const { order, duplicate } = await createOrder({
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      state,
      pinCode,
      country,
      items,
      paymentMethod: paymentMethod === 'manual_upi' ? 'manual_upi' : 'razorpay',
      idempotencyKey
    });

    res.status(duplicate ? 200 : 201).json({ order, duplicate });
  } catch (err) {
    if (err.message?.startsWith('Unknown product')) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

// 2. Create Razorpay Order for existing pending_payment order
router.post('/payment/create-order', async (req, res, next) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(503).json({
        error: 'Razorpay keys are not configured on the server (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).'
      });
    }

    const { orderId, orderNumber } = req.body || {};
    const targetId = orderId || orderNumber;
    if (!targetId) return res.status(400).json({ error: 'orderId is required.' });

    const order = await getOrderByIdOrOrderId(targetId);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ error: 'Order is already paid.' });
    }

    const amountPaise = Math.round(Number(order.totalAmount ?? order.total) * 100);
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderId
    });

    await setOrderRazorpayId(order.orderId, rzpOrder.id);

    res.json({
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId,
      appOrderId: order.orderId
    });
  } catch (err) {
    next(err);
  }
});

// 3. Verify Razorpay Payment Signature (HMAC-SHA256, idempotent)
router.post('/payment/verify', async (req, res, next) => {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(503).json({ error: 'Razorpay secret is not configured.' });
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
    }

    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      if (orderId || razorpay_order_id) {
        await markOrderPaymentFailed({ orderId, razorpayOrderId: razorpay_order_id });
      }
      return res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
    }

    const result = await markOrderPaid({
      orderId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id
    });
    if (!result) return res.status(404).json({ error: 'Order not found.' });

    if (!result.alreadyPaid) {
      await triggerAdminWhatsAppOnce(result.order);
    }

    res.json({ order: result.order, alreadyPaid: result.alreadyPaid });
  } catch (err) {
    next(err);
  }
});

// 4. Razorpay Webhook (rawBody signature verification, idempotent)
router.post('/payment/webhook', async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    if (!webhookSecret || !signature || !req.rawBody) {
      return res.status(400).json({ error: 'Webhook secret or signature missing.' });
    }

    const expectedSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.rawBody)
      .digest('hex');

    if (expectedSig !== signature) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const event = req.body?.event;
    const paymentEntity = req.body?.payload?.payment?.entity;
    const orderEntity = req.body?.payload?.order?.entity;
    const rzpOrderId = paymentEntity?.order_id || orderEntity?.id;
    const rzpPaymentId = paymentEntity?.id || '';

    if (event === 'payment.captured' || event === 'order.paid') {
      const result = await markOrderPaid({
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId
      });
      if (result && !result.alreadyPaid) {
        await triggerAdminWhatsAppOnce(result.order);
      }
    } else if (event === 'payment.failed') {
      await markOrderPaymentFailed({ razorpayOrderId: rzpOrderId });
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

// 5. Optional Manual UPI Screenshot Upload (Cloudinary)
router.post('/payment/manual-upi', async (req, res, next) => {
  try {
    const { orderId, screenshotDataUrl } = req.body || {};
    if (!orderId || !screenshotDataUrl) {
      return res.status(400).json({ error: 'orderId and screenshotDataUrl are required.' });
    }

    const validation = validateScreenshotDataUrl(screenshotDataUrl);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const url = await uploadScreenshotToCloudinary(screenshotDataUrl);
    const updated = await markOrderManualUpi(orderId, url);
    if (!updated) return res.status(404).json({ error: 'Order not found.' });

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

// 6. Customer Order Tracking (Order ID + Registered Phone)
router.get('/orders/track/:orderId', async (req, res, next) => {
  try {
    const { phone } = req.query;
    if (!phone) {
      return res.status(400).json({ error: 'Registered phone number is required.' });
    }
    const tracking = await trackOrder(req.params.orderId, String(phone));
    if (tracking === null) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (tracking === false) {
      return res.status(403).json({ error: 'Phone number does not match this Order ID.' });
    }
    res.json({ tracking });
  } catch (err) {
    next(err);
  }
});

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const keyBuf = Buffer.from(key, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
}

router.post('/auth/register', async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email, phone number, and password are required.' });
    }
    if (phone.replace(/\D/g, '').length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const user = await registerManualUser({
      name,
      email,
      phone,
      passwordHash: hashPassword(password)
    });

    const token = jwt.sign(
      { id: String(user._id), email: user.email, name: user.name, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: { _id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: String(user._id), email: user.email, name: user.name, phone: user.phone || '', role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        avatar: user.avatar || '',
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/google', async (req, res, next) => {
  try {
    const googleClientId = process.env.GOOGLE_CLIENT_ID;
    const { credential } = req.body || {};
    if (!googleClientId) {
      return res.status(503).json({ error: 'GOOGLE_CLIENT_ID is not configured on the server.' });
    }
    if (!credential) {
      return res.status(400).json({ error: 'Google credential token is required.' });
    }

    const client = new OAuth2Client(googleClientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleClientId
    });
    const payload = ticket.getPayload();
    if (!payload?.email) {
      return res.status(400).json({ error: 'Google account email not found.' });
    }

    const user = await upsertGoogleUser({
      name: payload.name || payload.email.split('@')[0],
      email: payload.email,
      googleId: payload.sub || '',
      avatar: payload.picture || ''
    });

    const token = jwt.sign(
      { id: String(user._id), email: user.email, name: user.name, role: user.role || 'customer' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get('/auth/me', (req, res) => {
  const decoded = getAuthUser(req);
  if (!decoded) return res.status(401).json({ error: 'Unauthorized.' });
  res.json({ user: decoded });
});

router.get('/orders/my-orders', async (req, res, next) => {
  try {
    const decoded = getAuthUser(req);
    const email = decoded?.email || String(req.query.email || '').trim();
    if (!email) return res.status(400).json({ error: 'Authentication or email is required.' });
    const orders = await findOrdersByEmail(email);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// 7. Admin Orders Dashboard APIs
router.get('/admin/orders', requireAdmin, async (_req, res, next) => {
  try {
    const orders = await listAllOrders();
    const stats = computeOrderStats(orders);
    res.json({ orders, stats });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/orders/:id', requireAdmin, async (req, res, next) => {
  try {
    const order = await getOrderByIdOrOrderId(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/orders/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const { orderStatus, paymentStatus, courierName, trackingNumber } = req.body || {};
    const before = await getOrderByIdOrOrderId(req.params.id);
    if (!before) return res.status(404).json({ error: 'Order not found.' });

    const updated = await updateOrderStatusAndShipping(req.params.id, {
      orderStatus,
      paymentStatus,
      courierName,
      trackingNumber
    });

    if (paymentStatus === 'paid' && before.paymentStatus !== 'paid') {
      await triggerAdminWhatsAppOnce(updated);
    }

    if (orderStatus === 'shipped' && before.orderStatus !== 'shipped') {
      const shipRes = await notifyCustomerShipping(updated);
      if (shipRes.sent) {
        await updateWhatsAppStatus(updated.orderId, { shippingNotified: true });
      }
    }

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/whatsapp/test', requireAdmin, async (_req, res) => {
  const sampleOrder = {
    orderId: 'ORD-TEST1',
    customerName: 'Test Customer',
    customerPhone: '9876543210',
    items: [{ title: '2027 ChhabiKatha Calendar', qty: 1 }],
    quantity: 1,
    productPrice: 499,
    shippingCharge: 0,
    totalAmount: 499,
    razorpayPaymentId: 'pay_test_123456',
    paymentStatus: 'paid',
    shippingAddress: '123 Test Street',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pinCode: '751001'
  };
  const result = await sendOrderNotification(sampleOrder);
  res.status(result.sent ? 200 : 502).json(result);
});

export default router;
