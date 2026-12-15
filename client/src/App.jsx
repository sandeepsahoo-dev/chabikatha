import { useEffect, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { API_BASE } from './apiBase.js';
import AnnouncementBar from './components/AnnouncementBar.jsx';
import Header from './components/Header.jsx';
import MarqueeStrip from './components/MarqueeStrip.jsx';
import HeroSection from './components/HeroSection.jsx';
import ColouringBookSection from './components/ColouringBookSection.jsx';
import LimeFreebiesSection from './components/LimeFreebiesSection.jsx';
import Footer from './components/Footer.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import SiteModal from './components/SiteModal.jsx';
import DukaanPage from './pages/DukaanPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import MyOrdersPage from './pages/MyOrdersPage.jsx';

const FALLBACK_PRODUCTS = [
  {
    slug: 'calendar-2027',
    title: '2027 ChhabiKatha Calendar (pre-order)',
    price: 675,
    badge: 'pre-order',
    image: '/assets/calendar-polaroid.png',
    description:
      'Spiral-bound 2027 desk calendar filled with 12 months of cozy doodles, Minty chaos, and good karma.'
  }
];

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [productsLoaded, setProductsLoaded] = useState(false);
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
  const [redirectAfterLogin, setRedirectAfterLogin] = useState('');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('nd_auth_token') || '');
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nd_auth_user') || 'null');
    } catch {
      return null;
    }
  });

  function handleLoginSuccess(token, user) {
    localStorage.setItem('nd_auth_token', token);
    localStorage.setItem('nd_auth_user', JSON.stringify(user));
    setAuthToken(token);
    setAuthUser(user);
    showToast(`Welcome, ${user.name}!`);
    if (redirectAfterLogin) {
      const target = redirectAfterLogin;
      setRedirectAfterLogin('');
      setModalState(null);
      navigate(target);
    }
  }

  function handleRequireLoginForCheckout() {
    setRedirectAfterLogin('/checkout');
    setModalState({ type: 'account' });
    showToast('Please log in first to continue to checkout!');
  }

  function handleLogout() {
    localStorage.removeItem('nd_auth_token');
    localStorage.removeItem('nd_auth_user');
    setAuthToken('');
    setAuthUser(null);
    showToast('Logged out.');
  }

  const activeNav = location.pathname.startsWith('/dukaan') ? 'dukaan' : 'home';
  const isCheckoutRoute = location.pathname.startsWith('/checkout');

  useEffect(() => {
    localStorage.setItem('nd_cart', JSON.stringify(cart));
  }, [cart]);

  async function refreshProducts() {
    try {
      const res = await fetch(`${API_BASE}/api/products`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.products) {
        setProducts(data.products);
        setProductsLoaded(true);
      }
    } catch {}
  }

  useEffect(() => {
    refreshProducts();
  }, []);

  // Remove any stale/deleted products from cart once live products are loaded from DB
  useEffect(() => {
    if (!productsLoaded) return;
    const activeSlugs = new Set(products.map((p) => p.slug));
    setCart((prev) => {
      const filtered = prev.filter((item) => activeSlugs.has(item.slug));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [productsLoaded, products]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }

  function handleSelectNav(navId) {
    if (navId === 'home') {
      setModalState(null);
      navigate('/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (navId === 'dukaan') {
      setModalState(null);
      navigate('/dukaan');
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
    showToast(`Added "${product.title}" to your cart!`);
  }

  function handleUpdateQty(slug, delta) {
    setCart((prev) =>
      prev
        .map((item) => (item.slug === slug ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }

  function handleRemoveItem(slug) {
    setCart((prev) => prev.filter((item) => item.slug !== slug));
  }

  function handleOrderCreated(order) {
    setCart([]);
    setCartOpen(false);
    navigate('/');
    setModalState({ type: 'order-success', order });
    showToast(`Order ${order.orderNumber} confirmed!`);
  }

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      {!isCheckoutRoute && (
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
        </>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <main id="home">
              <MarqueeStrip />
              <HeroSection onBuyNow={() => navigate('/dukaan')} />
              <ColouringBookSection onSuccess={showToast} />
              <LimeFreebiesSection onTakeMeToCalendar={() => navigate('/dukaan')} />
            </main>
          }
        />
        <Route path="/dukaan" element={<DukaanPage products={products} onAddToCart={handleAddToCart} />} />
        <Route
          path="/product/:slug"
          element={
            <ProductDetailPage
              products={products}
              onAddToCart={handleAddToCart}
              onToast={showToast}
            />
          }
        />
        <Route
          path="/admin"
          element={
            <AdminPage
              products={products}
              onProductsChanged={refreshProducts}
              onToast={showToast}
            />
          }
        />
        <Route
          path="/my-orders"
          element={
            <MyOrdersPage
              authUser={authUser}
              authToken={authToken}
              onOpenAccount={() => setModalState({ type: 'account' })}
            />
          }
        />
        <Route
          path="/cart"
          element={
            <CartPage
              cart={cart}
              authUser={authUser}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onRequireLoginForCheckout={handleRequireLoginForCheckout}
            />
          }
        />
        <Route
          path="/checkout"
          element={
            <CheckoutPage
              cart={cart}
              authUser={authUser}
              onOrderCreated={handleOrderCreated}
              onOpenAccount={handleRequireLoginForCheckout}
            />
          }
        />
      </Routes>

      {!isCheckoutRoute && (
        <Footer
          onOpenCalendar={() => navigate('/dukaan')}
          onOpenSection={(type) => setModalState({ type })}
          onOpenPolicy={(policyKey) => setModalState({ type: 'policy', policyKey })}
          onSocialClick={(network) => showToast(`Opening ChhabiKatha on ${network}!`)}
        />
      )}

      <CartDrawer
        isOpen={cartOpen}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onBrowseDukaan={() => {
          setCartOpen(false);
          navigate('/dukaan');
        }}
      />

      <SiteModal
        modalState={modalState}
        products={products}
        authUser={authUser}
        authToken={authToken}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        onClose={() => setModalState(null)}
        onAddToCart={handleAddToCart}
        onOpenDukaan={() => {
          setModalState(null);
          navigate('/dukaan');
        }}
        onToast={showToast}
      />

      <div className={`toast-msg ${toast ? 'visible' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
