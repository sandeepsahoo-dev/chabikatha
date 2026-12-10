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
    return Product.find().sort({ price: 1 }).lean();
  }
  return readLocalDb().products;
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

export async function createOrder({ customerName, customerEmail, shippingAddress, items }) {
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
    status: 'Pre-Order Confirmed'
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
