import crypto from 'node:crypto';
import { Router } from 'express';
import Razorpay from 'razorpay';
import {
  addProductReview,
  addWaitlistEntry,
  createContactMessage,
  createOrder,
  createProduct,
  deleteProduct,
  findOrdersByEmail,
  getProductBySlug,
  getWaitlistStats,
  isMongoActive,
  joinSecretClub,
  listProducts,
  updateProduct
} from '../store.js';

const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'Sandeep2274';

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
    const { author, rating, comment } = req.body || {};
    if (!author || !comment) {
      return res.status(400).json({ error: 'Author and review comment are required.' });
    }
    const product = await addProductReview(req.params.slug, { author, rating, comment });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.status(201).json({ product });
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

router.post('/admin/products', requireAdmin, async (req, res, next) => {
  try {
    const { title, price, description } = req.body || {};
    if (!title || price === undefined || !description) {
      return res.status(400).json({ error: 'Title, price, and description are required.' });
    }
    const product = await createProduct(req.body);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/products/:slug', requireAdmin, async (req, res, next) => {
  try {
    const product = await updateProduct(req.params.slug, req.body || {});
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

router.post('/payments/razorpay/order', async (req, res, next) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(503).json({
        error: 'Razorpay keys are not configured on the server (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).'
      });
    }

    const { items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required.' });
    }

    const products = await listProducts();
    const productMap = new Map(products.map((p) => [p.slug, p]));
    let subtotal = 0;
    for (const item of items) {
      const prod = productMap.get(item.slug);
      if (!prod) return res.status(400).json({ error: `Unknown product: ${item.slug}` });
      subtotal += prod.price * Math.max(1, Number(item.qty) || 1);
    }

    const delivery = subtotal >= 1499 ? 0 : 63;
    const amountPaise = Math.round((subtotal + delivery) * 100);

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`
    });

    res.json({
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId
    });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/razorpay/verify', async (req, res, next) => {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(503).json({ error: 'Razorpay secret is not configured.' });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      customerName,
      customerEmail,
      shippingAddress,
      items
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
    }

    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
    }

    const order = await createOrder({
      customerName,
      customerEmail,
      shippingAddress,
      items,
      paymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
      paymentStatus: 'paid',
      status: 'Paid (Razorpay)'
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
