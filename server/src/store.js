import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Product from './models/Product.js';
import WaitlistEntry from './models/WaitlistEntry.js';
import Order from './models/Order.js';
import ContactMessage from './models/ContactMessage.js';
import SecretClubMember from './models/SecretClubMember.js';
import { DEFAULT_PRODUCTS } from './seed/seedProducts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localDataPath = path.resolve(__dirname, '../data/local-db.json');

let useMongo = false;

export function setMongoActive(active) {
  useMongo = Boolean(active);
}

export function isMongoActive() {
  return useMongo;
}

function readLocalDb() {
  if (!fs.existsSync(localDataPath)) {
    const initial = {
      products: DEFAULT_PRODUCTS,
      waitlist: [],
      orders: [],
      contacts: [],
      secretClub: []
    };
    fs.mkdirSync(path.dirname(localDataPath), { recursive: true });
    fs.writeFileSync(localDataPath, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(localDataPath, 'utf8'));
}

function writeLocalDb(data) {
  fs.mkdirSync(path.dirname(localDataPath), { recursive: true });
  fs.writeFileSync(localDataPath, JSON.stringify(data, null, 2));
}

export async function listProducts() {
  if (useMongo) {
    return Product.find().sort({ createdAt: -1 }).lean();
  }
  return readLocalDb().products;
}

export async function getProductBySlug(slug) {
  if (useMongo) {
    return Product.findOne({ slug }).lean();
  }
  return readLocalDb().products.find((p) => p.slug === slug) || null;
}

export async function createProduct(payload) {
  const baseSlug = (payload.slug || payload.title || 'product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const doc = {
    slug,
    title: payload.title,
    price: Number(payload.price) || 675,
    badge: payload.badge ?? 'pre-order',
    image: payload.image || '/assets/calendar-polaroid.png',
    previewImages: Array.isArray(payload.previewImages) ? payload.previewImages : [],
    description: payload.description || '',
    stock: Number(payload.stock) || 200,
    category: payload.category || 'calendar',
    reviews: []
  };

  if (useMongo) {
    return Product.create(doc);
  }
  const db = readLocalDb();
  const record = { _id: `prod_${Date.now()}`, ...doc, createdAt: new Date().toISOString() };
  db.products.unshift(record);
  writeLocalDb(db);
  return record;
}

export async function updateProduct(slug, updates) {
  const clean = {
    ...(updates.title !== undefined && { title: updates.title }),
    ...(updates.price !== undefined && { price: Number(updates.price) }),
    ...(updates.badge !== undefined && { badge: updates.badge }),
    ...(updates.image !== undefined && { image: updates.image }),
    ...(updates.previewImages !== undefined && { previewImages: updates.previewImages }),
    ...(updates.description !== undefined && { description: updates.description }),
    ...(updates.stock !== undefined && { stock: Number(updates.stock) }),
    ...(updates.category !== undefined && { category: updates.category })
  };

  if (useMongo) {
    return Product.findOneAndUpdate({ slug }, { $set: clean }, { new: true }).lean();
  }
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  db.products[idx] = { ...db.products[idx], ...clean };
  writeLocalDb(db);
  return db.products[idx];
}

export async function deleteProduct(slug) {
  if (useMongo) {
    const res = await Product.findOneAndDelete({ slug });
    return Boolean(res);
  }
  const db = readLocalDb();
  const before = db.products.length;
  db.products = db.products.filter((p) => p.slug !== slug);
  writeLocalDb(db);
  return db.products.length < before;
}

export async function addProductReview(slug, { author, rating, comment }) {
  const review = {
    _id: `rev_${Date.now()}`,
    author: author.trim(),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    comment: comment.trim(),
    createdAt: new Date().toISOString()
  };

  if (useMongo) {
    return Product.findOneAndUpdate(
      { slug },
      { $push: { reviews: review } },
      { new: true }
    ).lean();
  }
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  if (!Array.isArray(db.products[idx].reviews)) db.products[idx].reviews = [];
  db.products[idx].reviews.push(review);
  writeLocalDb(db);
  return db.products[idx];
}

export async function getWaitlistStats() {
  if (useMongo) {
    const count = await WaitlistEntry.countDocuments();
    return { count };
  }
  return { count: readLocalDb().waitlist.length };
}

export async function addWaitlistEntry({ name, email, notifyOnLaunch, preference }) {
  if (useMongo) {
    return WaitlistEntry.create({ name, email, notifyOnLaunch, preference });
  }
  const db = readLocalDb();
  const entry = {
    _id: `wl_${Date.now()}`,
    name,
    email,
    notifyOnLaunch: Boolean(notifyOnLaunch),
    preference,
    createdAt: new Date().toISOString()
  };
  db.waitlist.push(entry);
  writeLocalDb(db);
  return entry;
}

export async function createOrder({
  customerName,
  customerEmail,
  shippingAddress,
  items,
  paymentId = '',
  razorpayOrderId = '',
  paymentStatus = 'pending',
  status = 'Pre-Order Confirmed'
}) {
  const products = await listProducts();
  const productMap = new Map(products.map((p) => [p.slug, p]));

  const normalizedItems = items.map((item) => {
    const catalogItem = productMap.get(item.slug);
    if (!catalogItem) {
      throw new Error(`Unknown product: ${item.slug}`);
    }
    const qty = Math.max(1, Number(item.qty) || 1);
    return {
      slug: catalogItem.slug,
      title: catalogItem.title,
      price: catalogItem.price,
      qty
    };
  });

  const subtotal = normalizedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingFee = subtotal >= 1499 ? 0 : 99;
  const total = subtotal + shippingFee;
  const includesFreeColouringBook = normalizedItems.some(
    (item) => item.slug === 'calendar-2027' || item.slug === 'karma-bundle'
  );
  const orderNumber = `ND2027-${Math.floor(100000 + Math.random() * 900000)}`;

  const payload = {
    orderNumber,
    customerName,
    customerEmail,
    shippingAddress: shippingAddress || '',
    items: normalizedItems,
    subtotal,
    shippingFee,
    total,
    includesFreeColouringBook,
    paymentId,
    razorpayOrderId,
    paymentStatus,
    status
  };

  if (useMongo) {
    return Order.create(payload);
  }
  const db = readLocalDb();
  const record = { _id: `ord_${Date.now()}`, ...payload, createdAt: new Date().toISOString() };
  db.orders.push(record);
  writeLocalDb(db);
  return record;
}

export async function findOrdersByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (useMongo) {
    return Order.find({ customerEmail: normalized }).sort({ createdAt: -1 }).lean();
  }
  return readLocalDb().orders.filter((o) => o.customerEmail.toLowerCase() === normalized);
}

export async function createContactMessage({ name, email, message }) {
  if (useMongo) {
    return ContactMessage.create({ name, email, message });
  }
  const db = readLocalDb();
  const record = {
    _id: `msg_${Date.now()}`,
    name,
    email,
    message,
    createdAt: new Date().toISOString()
  };
  db.contacts.push(record);
  writeLocalDb(db);
  return record;
}

export async function joinSecretClub(email) {
  const normalized = email.trim().toLowerCase();
  const memberCode = `MINTY-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  if (useMongo) {
    const existing = await SecretClubMember.findOne({ email: normalized }).lean();
    if (existing) return existing;
    return SecretClubMember.create({ email: normalized, memberCode });
  }

  const db = readLocalDb();
  const existing = db.secretClub.find((m) => m.email === normalized);
  if (existing) return existing;
  const member = {
    _id: `sc_${Date.now()}`,
    email: normalized,
    memberCode,
    createdAt: new Date().toISOString()
  };
  db.secretClub.push(member);
  writeLocalDb(db);
  return member;
}
