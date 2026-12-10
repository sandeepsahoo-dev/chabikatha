import Product from '../models/Product.js';

export const DEFAULT_PRODUCTS = [
  {
    slug: 'calendar-2027',
    title: 'The 2027 Neha Doodles Desk Calendar',
    price: 999,
    badge: 'Free Colouring Book (First 200 Orders!)',
    image: '/assets/calendar-polaroid.png',
    description:
      'Spiral-bound 2027 desk calendar filled with 12 months of cozy doodles, Minty chaos, and good karma.',
    stock: 200,
    category: 'calendar'
  },
  {
    slug: 'sticker-pack',
    title: 'Minty & Friends Glossy Sticker Sheet',
    price: 299,
    badge: 'Minty Approved',
    image: '/assets/scooter-mascot.png',
    description:
      'Die-cut vinyl stickers including the smiley sun, scooter Minty, and chibi doodle crew.',
    stock: 150,
    category: 'merch'
  },
  {
    slug: 'karma-bundle',
    title: '2027 Good Karma Bundle (2 Calendars)',
    price: 1799,
    badge: 'Unlock Free Shipping!',
    image: '/assets/hero-boy-cow.jpg',
    description:
      'One for your desk and one for your bestie. Automatically qualifies for free shipping over Rs. 1499!',
    stock: 75,
    category: 'bundle'
  }
];

export async function seedProductsIfEmpty() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(DEFAULT_PRODUCTS);
  }
}
