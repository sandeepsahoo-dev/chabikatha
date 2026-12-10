import { Router } from 'express';
import {
  addWaitlistEntry,
  createContactMessage,
  createOrder,
  findOrdersByEmail,
  getWaitlistStats,
  isMongoActive,
  joinSecretClub,
  listProducts
} from '../store.js';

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
      message: 'Message received! We will reply from neha.doodles@gmail.com.',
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

export default router;
