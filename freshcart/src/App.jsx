import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Routes, Route, Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import { api, getToken } from './api.js';
import { Login, Register, Forgot, ChangePassword } from './pages/Auth.jsx';
import { Home, Products, ProductDetails, Brands, BrandDetails, Categories, CategoryDetails } from './pages/Catalog.jsx';
import { Cart, Wishlist, Checkout, Orders } from './pages/Shop.jsx';

const Ctx = createContext();
export const useApp = () => useContext(Ctx);

function Protected({ children }) { return getToken() ? children : <Navigate to="/login" replace />; }

export default function App() {
  const nav = useNavigate();
  const [token, setToken] = useState(getToken());
  const [cartCount, setCartCount] = useState(0);
  const [wish, setWish] = useState([]);
  const [toast, setToast] = useState('');

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2500); };
  const refresh = useCallback(async () => {
    if (!getToken()) { setCartCount(0); setWish([]); return; }
    try { setCartCount((await api('/cart')).numOfCartItems || 0); } catch { setCartCount(0); }
    try { setWish((await api('/wishlist')).data.map((p) => p.id)); } catch { setWish([]); }
  }, []);
  useEffect(() => { refresh(); }, [token, refresh]);

  const login = (t) => { localStorage.setItem('token', t); setToken(t); nav('/'); };
  const logout = () => { localStorage.removeItem('token'); setToken(null); nav('/login'); };
  const addToCart = async (id) => {
    if (!getToken()) return nav('/login');
    try { const d = await api('/cart', { method: 'POST', body: { productId: id } }); setCartCount(d.numOfCartItems); say('Added to cart'); } catch (e) { say(e.message); }
  };
  const toggleWish = async (id) => {
    if (!getToken()) return nav('/login');
    const on = wish.includes(id);
    try {
      const d = await api(on ? `/wishlist/${id}` : '/wishlist', { method: on ? 'DELETE' : 'POST', body: on ? undefined : { productId: id } });
      setWish(d.data); say(on ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (e) { say(e.message); }
  };

  return (
    <Ctx.Provider value={{ token, login, logout, cartCount, wish, addToCart, toggleWish, say, refresh }}>
      <header className="nav">
        <Link to="/" className="logo">FreshCart</Link>
        <nav>
          {['products', 'categories', 'brands'].map((p) => <NavLink key={p} to={'/' + p}>{p[0].toUpperCase() + p.slice(1)}</NavLink>)}
          {token && <><NavLink to="/wishlist">Wishlist ({wish.length})</NavLink><NavLink to="/cart">Cart ({cartCount})</NavLink><NavLink to="/orders">Orders</NavLink><NavLink to="/change-password">Password</NavLink></>}
        </nav>
        <div>{token ? <button className="btn ghost" onClick={logout}>Log out</button> : <><Link to="/login">Log in</Link> <Link className="btn" to="/register">Sign up</Link></>}</div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="/change-password" element={<Protected><ChangePassword /></Protected>} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/brands" element={<Brands />} />
          <Route path="/brands/:id" element={<BrandDetails />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/categories/:id" element={<CategoryDetails />} />
          <Route path="/cart" element={<Protected><Cart /></Protected>} />
          <Route path="/wishlist" element={<Protected><Wishlist /></Protected>} />
          <Route path="/checkout/:cartId" element={<Protected><Checkout /></Protected>} />
          <Route path="/orders" element={<Protected><Orders /></Protected>} />
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go home</Link></p>} />
        </Routes>
      </main>
      {toast && <div className="toast">{toast}</div>}
    </Ctx.Provider>
  );
}
