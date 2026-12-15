import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Product from './models/Product.js';
import WaitlistEntry from './models/WaitlistEntry.js';
import Order from './models/Order.js';
import ContactMessage from './models/ContactMessage.js';
import SecretClubMember from './models/SecretClubMember.js';
import User from './models/User.js';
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

export async function listProducts({ includeDeleted = false } = {}) {
  if (useMongo) {
    const query = includeDeleted ? {} : { isDeleted: { $ne: true } };
    return Product.find(query).sort({ createdAt: -1 }).lean();
  }
  const all = readLocalDb().products;
  return includeDeleted ? all : all.filter((p) => !p.isDeleted);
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
    discountPrice: Number(payload.discountPrice) || 0,
    badge: payload.badge ?? 'pre-order',
    image: payload.image || '/assets/calendar-polaroid.png',
    imagePublicId: payload.imagePublicId || '',
    previewImages: Array.isArray(payload.previewImages) ? payload.previewImages : [],
    previewImagePublicIds: Array.isArray(payload.previewImagePublicIds) ? payload.previewImagePublicIds : [],
    description: payload.description || '',
    stock: payload.stock !== undefined ? Math.max(0, Number(payload.stock)) : 200,
    reservedStock: 0,
    category: payload.category || 'calendar',
    status: payload.status === 'Out of Stock' ? 'Out of Stock' : 'Active',
    isDeleted: false,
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
    ...(updates.discountPrice !== undefined && { discountPrice: Number(updates.discountPrice) }),
    ...(updates.badge !== undefined && { badge: updates.badge }),
    ...(updates.image !== undefined && { image: updates.image }),
    ...(updates.imagePublicId !== undefined && { imagePublicId: updates.imagePublicId }),
    ...(updates.previewImages !== undefined && { previewImages: updates.previewImages }),
    ...(updates.previewImagePublicIds !== undefined && { previewImagePublicIds: updates.previewImagePublicIds }),
    ...(updates.description !== undefined && { description: updates.description }),
    ...(updates.stock !== undefined && { stock: Math.max(0, Number(updates.stock)) }),
    ...(updates.category !== undefined && { category: updates.category }),
    ...(updates.status !== undefined && { status: updates.status }),
    ...(updates.isDeleted !== undefined && { isDeleted: Boolean(updates.isDeleted) })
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

export async function addProductReview(slug, { author, rating, comment, clientToken = '' }) {
  const baseReview = {
    author: author.trim(),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    comment: comment.trim(),
    clientToken: String(clientToken || '')
  };

  if (useMongo) {
    return Product.findOneAndUpdate(
      { slug },
      { $push: { reviews: baseReview } },
      { new: true }
    ).lean();
  }
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  if (!Array.isArray(db.products[idx].reviews)) db.products[idx].reviews = [];
  db.products[idx].reviews.push({
    _id: `rev_${Date.now()}`,
    ...baseReview,
    createdAt: new Date().toISOString()
  });
  writeLocalDb(db);
  return db.products[idx];
}

export async function updateProductReview(slug, reviewId, { rating, comment, clientToken = '', isAdmin = false }) {
  if (useMongo) {
    const product = await Product.findOne({ slug });
    if (!product) return null;
    const rev = product.reviews.id(reviewId);
    if (!rev) return 'NOT_FOUND';
    if (!isAdmin && (!clientToken || rev.clientToken !== clientToken)) return 'FORBIDDEN';
    if (rating !== undefined) rev.rating = Math.min(5, Math.max(1, Number(rating) || 5));
    if (comment !== undefined) rev.comment = comment.trim();
    await product.save();
    return product.toObject();
  }
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  const rev = (db.products[idx].reviews || []).find((r) => String(r._id) === String(reviewId));
  if (!rev) return 'NOT_FOUND';
  if (!isAdmin && (!clientToken || rev.clientToken !== clientToken)) return 'FORBIDDEN';
  if (rating !== undefined) rev.rating = Math.min(5, Math.max(1, Number(rating) || 5));
  if (comment !== undefined) rev.comment = comment.trim();
  writeLocalDb(db);
  return db.products[idx];
}

export async function deleteProductReview(slug, reviewId, { clientToken = '', isAdmin = false }) {
  if (useMongo) {
    const product = await Product.findOne({ slug });
    if (!product) return null;
    const rev = product.reviews.id(reviewId);
    if (!rev) return 'NOT_FOUND';
    if (!isAdmin && (!clientToken || rev.clientToken !== clientToken)) return 'FORBIDDEN';
    product.reviews.pull({ _id: reviewId });
    await product.save();
    return product.toObject();
  }
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  const reviews = db.products[idx].reviews || [];
  const rev = reviews.find((r) => String(r._id) === String(reviewId));
  if (!rev) return 'NOT_FOUND';
  if (!isAdmin && (!clientToken || rev.clientToken !== clientToken)) return 'FORBIDDEN';
  db.products[idx].reviews = reviews.filter((r) => String(r._id) !== String(reviewId));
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

async function reserveStockForItems(items) {
  const reserved = [];
  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    if (useMongo) {
      const updated = await Product.findOneAndUpdate(
        {
          slug: item.slug,
          isDeleted: { $ne: true },
          status: { $ne: 'Out of Stock' },
          stock: { $gte: qty }
        },
        { $inc: { stock: -qty, reservedStock: qty } },
        { new: true }
      ).lean();
      if (!updated) {
        await releaseStockForItems(reserved);
        throw new Error(`Insufficient stock or unavailable product: ${item.slug}`);
      }
      reserved.push({ slug: updated.slug, title: updated.title, price: Number(updated.discountPrice || updated.price), image: updated.image, qty });
    } else {
      const db = readLocalDb();
      const idx = db.products.findIndex((p) => p.slug === item.slug && !p.isDeleted);
      if (idx === -1 || db.products[idx].status === 'Out of Stock' || (db.products[idx].stock ?? 200) < qty) {
        await releaseStockForItems(reserved);
        throw new Error(`Insufficient stock or unavailable product: ${item.slug}`);
      }
      db.products[idx].stock = (db.products[idx].stock ?? 200) - qty;
      db.products[idx].reservedStock = (db.products[idx].reservedStock ?? 0) + qty;
      writeLocalDb(db);
      const p = db.products[idx];
      reserved.push({ slug: p.slug, title: p.title, price: Number(p.discountPrice || p.price), image: p.image, qty });
    }
  }
  return reserved;
}

async function releaseStockForItems(items) {
  for (const item of items) {
    const qty = Math.max(1, Number(item.qty) || 1);
    if (useMongo) {
      await Product.updateOne(
        { slug: item.slug, reservedStock: { $gte: qty } },
        { $inc: { stock: qty, reservedStock: -qty } }
      );
    } else {
      const db = readLocalDb();
      const idx = db.products.findIndex((p) => p.slug === item.slug);
      if (idx !== -1) {
        db.products[idx].stock = (db.products[idx].stock ?? 0) + qty;
        db.products[idx].reservedStock = Math.max(0, (db.products[idx].reservedStock ?? 0) - qty);
        writeLocalDb(db);
      }
    }
  }
}

export async function createOrder({
  customerName,
  customerEmail,
  customerPhone = '',
  shippingAddress,
  houseNumber = '',
  street = '',
  city = '',
  district = '',
  state = '',
  pinCode = '',
  country = 'India',
  items,
  paymentMethod = 'razorpay',
  idempotencyKey = '',
  paymentId = '',
  razorpayOrderId = '',
  paymentStatus = 'pending',
  orderStatus = 'pending_payment'
}) {
  if (idempotencyKey) {
    if (useMongo) {
      const existing = await Order.findOne({ idempotencyKey }).lean();
      if (existing) return { order: existing, duplicate: true };
    } else {
      const existing = readLocalDb().orders.find((o) => o.idempotencyKey === idempotencyKey);
      if (existing) return { order: existing, duplicate: true };
    }
  }

  const normalizedItems = await reserveStockForItems(items);

  const quantity = normalizedItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = normalizedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingCharge = 0;
  const totalAmount = subtotal + shippingCharge;
  const includesFreeColouringBook = normalizedItems.some(
    (item) => item.slug === 'calendar-2027' || item.slug === 'karma-bundle'
  );
  const orderId = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;

  const payload = {
    orderId,
    orderNumber: orderId,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    customerName: customerName.trim(),
    customerEmail: customerEmail.trim().toLowerCase(),
    customerPhone: customerPhone.trim(),
    shippingAddress: (shippingAddress || '').trim(),
    city: city.trim(),
    state: state.trim(),
    pinCode: pinCode.trim(),
    country: country.trim() || 'India',
    items: normalizedItems,
    quantity,
    productPrice: normalizedItems[0]?.price || subtotal,
    subtotal,
    shippingCharge,
    shippingFee: shippingCharge,
    totalAmount,
    total: totalAmount,
    includesFreeColouringBook,
    paymentMethod,
    paymentId,
    razorpayPaymentId: paymentId,
    razorpayOrderId,
    paymentStatus,
    orderStatus,
    status: orderStatus,
    paymentScreenshotUrl: '',
    courierName: '',
    trackingNumber: '',
    whatsappNotification: {
      adminNotified: false,
      adminError: '',
      customerNotified: false,
      shippingNotified: false
    }
  };

  if (useMongo) {
    const created = await Order.create(payload);
    return { order: created.toObject(), duplicate: false };
  }
  const db = readLocalDb();
  const record = { _id: `ord_${Date.now()}`, ...payload, createdAt: new Date().toISOString() };
  db.orders.push(record);
  writeLocalDb(db);
  return { order: record, duplicate: false };
}

export async function getOrderByOrderId(orderId) {
  if (useMongo) {
    return Order.findOne({ orderId }).lean();
  }
  return readLocalDb().orders.find((o) => o.orderId === orderId || o.orderNumber === orderId) || null;
}

export async function getOrderByIdOrOrderId(id) {
  if (useMongo) {
    return Order.findOne({ $or: [{ orderId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])] }).lean();
  }
  return readLocalDb().orders.find((o) => o.orderId === id || o._id === id) || null;
}

export async function setOrderRazorpayId(orderId, razorpayOrderId) {
  if (useMongo) {
    return Order.findOneAndUpdate({ orderId }, { $set: { razorpayOrderId } }, { new: true }).lean();
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.orderId === orderId);
  if (idx === -1) return null;
  db.orders[idx].razorpayOrderId = razorpayOrderId;
  writeLocalDb(db);
  return db.orders[idx];
}

export async function markOrderPaid({ orderId, razorpayOrderId, razorpayPaymentId }) {
  const filter = orderId ? { orderId } : { razorpayOrderId };
  if (useMongo) {
    const existing = await Order.findOne(filter).lean();
    if (!existing) return null;
    if (existing.paymentStatus === 'paid') {
      return { order: existing, alreadyPaid: true };
    }
    const updated = await Order.findOneAndUpdate(
      filter,
      {
        $set: {
          paymentStatus: 'paid',
          orderStatus: existing.orderStatus === 'pending_payment' ? 'confirmed' : existing.orderStatus,
          status: existing.orderStatus === 'pending_payment' ? 'confirmed' : existing.orderStatus,
          razorpayPaymentId,
          paymentId: razorpayPaymentId,
          ...(razorpayOrderId ? { razorpayOrderId } : {})
        }
      },
      { new: true }
    ).lean();
    return { order: updated, alreadyPaid: false };
  }

  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => (orderId ? o.orderId === orderId : o.razorpayOrderId === razorpayOrderId));
  if (idx === -1) return null;
  if (db.orders[idx].paymentStatus === 'paid') {
    return { order: db.orders[idx], alreadyPaid: true };
  }
  const nextStatus = db.orders[idx].orderStatus === 'pending_payment' ? 'confirmed' : db.orders[idx].orderStatus;
  db.orders[idx] = {
    ...db.orders[idx],
    paymentStatus: 'paid',
    orderStatus: nextStatus,
    status: nextStatus,
    razorpayPaymentId,
    paymentId: razorpayPaymentId,
    ...(razorpayOrderId ? { razorpayOrderId } : {})
  };
  writeLocalDb(db);
  return { order: db.orders[idx], alreadyPaid: false };
}

export async function markOrderPaymentFailed({ orderId, razorpayOrderId }) {
  const filter = orderId ? { orderId } : { razorpayOrderId };
  if (useMongo) {
    const existing = await Order.findOne(filter).lean();
    if (!existing || existing.paymentStatus === 'paid') return existing;
    return Order.findOneAndUpdate(filter, { $set: { paymentStatus: 'failed' } }, { new: true }).lean();
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => (orderId ? o.orderId === orderId : o.razorpayOrderId === razorpayOrderId));
  if (idx === -1 || db.orders[idx].paymentStatus === 'paid') return db.orders[idx] || null;
  db.orders[idx].paymentStatus = 'failed';
  writeLocalDb(db);
  return db.orders[idx];
}

export async function markOrderManualUpi(orderId, screenshotUrl) {
  if (useMongo) {
    return Order.findOneAndUpdate(
      { orderId },
      {
        $set: {
          paymentMethod: 'manual_upi',
          paymentStatus: 'awaiting_manual_verification',
          paymentScreenshotUrl: screenshotUrl
        }
      },
      { new: true }
    ).lean();
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.orderId === orderId);
  if (idx === -1) return null;
  db.orders[idx].paymentMethod = 'manual_upi';
  db.orders[idx].paymentStatus = 'awaiting_manual_verification';
  db.orders[idx].paymentScreenshotUrl = screenshotUrl;
  writeLocalDb(db);
  return db.orders[idx];
}

export async function updateWhatsAppStatus(orderId, patch) {
  if (useMongo) {
    const setObj = {};
    for (const [k, v] of Object.entries(patch)) {
      setObj[`whatsappNotification.${k}`] = v;
    }
    return Order.findOneAndUpdate({ orderId }, { $set: setObj }, { new: true }).lean();
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.orderId === orderId);
  if (idx === -1) return null;
  db.orders[idx].whatsappNotification = { ...(db.orders[idx].whatsappNotification || {}), ...patch };
  writeLocalDb(db);
  return db.orders[idx];
}

export async function listAllOrders() {
  if (useMongo) {
    return Order.find().sort({ createdAt: -1 }).lean();
  }
  return [...readLocalDb().orders].reverse();
}

export function computeOrderStats(orders) {
  return {
    totalOrders: orders.length,
    paidOrders: orders.filter((o) => o.paymentStatus === 'paid').length,
    pendingPayments: orders.filter(
      (o) => o.paymentStatus === 'pending' || o.paymentStatus === 'awaiting_manual_verification'
    ).length,
    processingOrders: orders.filter((o) => o.orderStatus === 'processing').length,
    totalRevenue: orders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + (Number(o.totalAmount ?? o.total) || 0), 0),
    shippedOrders: orders.filter((o) => o.orderStatus === 'shipped').length,
    deliveredOrders: orders.filter((o) => o.orderStatus === 'delivered').length,
    cancelledOrders: orders.filter((o) => o.orderStatus === 'cancelled').length
  };
}

export async function updateOrderStatusAndShipping(id, { orderStatus, paymentStatus, courierName, trackingNumber }) {
  const clean = {};
  if (orderStatus) {
    clean.orderStatus = orderStatus;
    clean.status = orderStatus;
  }
  if (paymentStatus) clean.paymentStatus = paymentStatus;
  if (courierName !== undefined) clean.courierName = courierName;
  if (trackingNumber !== undefined) clean.trackingNumber = trackingNumber;

  if (useMongo) {
    return Order.findOneAndUpdate(
      { $or: [{ orderId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])] },
      { $set: clean },
      { new: true }
    ).lean();
  }
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.orderId === id || o._id === id);
  if (idx === -1) return null;
  db.orders[idx] = { ...db.orders[idx], ...clean };
  writeLocalDb(db);
  return db.orders[idx];
}

export async function trackOrder(orderId, phone) {
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  if (!cleanPhone) return null;
  const order = await getOrderByOrderId(orderId.trim());
  if (!order) return null;
  const orderPhone = String(order.customerPhone || '').replace(/\D/g, '').slice(-10);
  if (!orderPhone || orderPhone !== cleanPhone) return false;
  return {
    orderId: order.orderId,
    productName: (order.items || []).map((i) => `${i.title} (x${i.qty})`).join(', '),
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    courierName: order.courierName || '',
    trackingNumber: order.trackingNumber || '',
    orderDate: order.createdAt
  };
}

export async function upsertGoogleUser({ name, email, googleId, avatar }) {
  const normalized = email.trim().toLowerCase();
  if (useMongo) {
    return User.findOneAndUpdate(
      { email: normalized },
      { $set: { name, googleId, avatar } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
  }
  const db = readLocalDb();
  if (!Array.isArray(db.users)) db.users = [];
  const idx = db.users.findIndex((u) => u.email === normalized);
  if (idx !== -1) {
    db.users[idx] = { ...db.users[idx], name, googleId, avatar };
    writeLocalDb(db);
    return db.users[idx];
  }
  const user = {
    _id: `usr_${Date.now()}`,
    name,
    email: normalized,
    googleId,
    avatar,
    role: 'customer',
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  writeLocalDb(db);
  return user;
}

export async function findUserByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (useMongo) {
    return User.findOne({ email: normalized }).lean();
  }
  const db = readLocalDb();
  return (db.users || []).find((u) => u.email === normalized) || null;
}

export async function registerManualUser({ name, email, phone, passwordHash }) {
  const normalized = email.trim().toLowerCase();
  if (useMongo) {
    const created = await User.create({
      name: name.trim(),
      email: normalized,
      phone: phone.trim(),
      passwordHash,
      role: 'customer'
    });
    return created.toObject();
  }
  const db = readLocalDb();
  if (!Array.isArray(db.users)) db.users = [];
  const user = {
    _id: `usr_${Date.now()}`,
    name: name.trim(),
    email: normalized,
    phone: phone.trim(),
    passwordHash,
    googleId: '',
    avatar: '',
    role: 'customer',
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  writeLocalDb(db);
  return user;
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
