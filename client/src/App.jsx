import { useEffect, useState } from 'react';
import AnnouncementBar from './components/AnnouncementBar.jsx';
import Header from './components/Header.jsx';
import MarqueeStrip from './components/MarqueeStrip.jsx';
import HeroSection from './components/HeroSection.jsx';
import ColouringBookSection from './components/ColouringBookSection.jsx';
import LimeFreebiesSection from './components/LimeFreebiesSection.jsx';
import Footer from './components/Footer.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import SiteModal from './components/SiteModal.jsx';

const FALLBACK_PRODUCTS = [
  {
    slug: 'calendar-2027',
    title: 'The 2027 Neha Doodles Desk Calendar',
    price: 999,
    badge: 'Free Colouring Book (First 200 Orders!)',
    image: '/assets/calendar-polaroid.png',
    description:
      'Spiral-bound 2027 desk calendar filled with 12 months of cozy doodles, Minty chaos, and good karma.'
  }
];

export default function App() {
  const [activeNav, setActiveNav] = useState('home');
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nd_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [modalState, setModalState] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    localStorage.setItem('nd_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    let ignore = false;
    fetch('/api/products')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.products?.length) {
          setProducts(data.products);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }

  function handleSelectNav(navId) {
    setActiveNav(navId);
    if (navId === 'home') {
      setModalState(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setModalState({ type: navId });
  }

  function handleAddToCart(product) {
    setCart((prev) => {
      const existing = prev.find((item) => item.slug === product.slug);
      if (existing) {
        return prev.map((item) =>
          item.slug === product.slug ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
    setCartOpen(true);
    showToast(`Added "${product.title}" to your bag!`);
  }

  function handleUpdateQty(slug, delta) {
    setCart((prev) =>
      prev
        .map((item) => (item.slug === slug ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }

  function handleOrderCreated(order) {
    setCart([]);
    setCartOpen(false);
    setModalState({ type: 'order-success', order });
    showToast(`Order ${order.orderNumber} confirmed!`);
  }

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <AnnouncementBar />
      <Header
        activeNav={activeNav}
        cartCount={cartCount}
        onSelectNav={handleSelectNav}
        onOpenAccount={() => setModalState({ type: 'account' })}
        onOpenCart={() => setCartOpen(true)}
        onSunClick={() => showToast('2027 is going to be YOUR year!')}
      />

      <main id="home">
        <MarqueeStrip />
        <HeroSection onBuyNow={() => setModalState({ type: 'calendar' })} />
        <ColouringBookSection onSuccess={showToast} />
        <LimeFreebiesSection onTakeMeToCalendar={() => setModalState({ type: 'calendar' })} />
      </main>

      <Footer
        onOpenCalendar={() => setModalState({ type: 'calendar' })}
        onOpenSection={(type) => setModalState({ type })}
        onOpenPolicy={(policyKey) => setModalState({ type: 'policy', policyKey })}
        onSocialClick={(network) => showToast(`Opening Neha.Doodles on ${network}!`)}
      />

      <CartDrawer
        isOpen={cartOpen}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onBrowseDukaan={() => {
          setCartOpen(false);
          setModalState({ type: 'dukaan' });
        }}
        onOrderCreated={handleOrderCreated}
      />

      <SiteModal
        modalState={modalState}
        products={products}
        onClose={() => setModalState(null)}
        onAddToCart={handleAddToCart}
        onOpenDukaan={() => setModalState({ type: 'dukaan' })}
        onToast={showToast}
      />

      <div className={`toast-msg ${toast ? 'visible' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
