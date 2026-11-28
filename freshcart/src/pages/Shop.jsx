import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, userId } from '../api.js';
import { useApp } from '../App.jsx';
import { ProductCard } from './Catalog.jsx';

export function Cart() {
  const { refresh, say } = useApp();
  const [cart, setCart] = useState(null); const [err, setErr] = useState('');
  const load = () => api('/cart').then(setCart).catch((e) => { setCart({ data: { products: [] }, numOfCartItems: 0 }); setErr(''); });
  useEffect(() => { load(); }, []);
  const act = async (path, opt) => { try { setCart(await api(path, opt)); refresh(); } catch (e) { say(e.message); } };
  if (!cart) return <p className="empty">Loading…</p>;
  const items = cart.data.products || [];
  if (!items.length) return <p className="empty">Your cart is empty. <Link to="/products">Browse products</Link></p>;
  return <>
    <h1>Cart ({cart.numOfCartItems})</h1>
    {items.map((i) => <div className="card line" key={i.product.id}>
      <img src={i.product.imageCover} alt="" /><div className="grow"><h3>{i.product.title}</h3><p>{i.price} EGP</p>
        <button className="link" onClick={() => act(`/cart/${i.product.id}`, { method: 'DELETE' })}>Remove</button></div>
      <div className="qty">
        <button className="btn ghost" onClick={() => i.count > 1 ? act(`/cart/${i.product.id}`, { method: 'PUT', body: { count: i.count - 1 } }) : act(`/cart/${i.product.id}`, { method: 'DELETE' })}>−</button>
        <span>{i.count}</span>
        <button className="btn ghost" onClick={() => act(`/cart/${i.product.id}`, { method: 'PUT', body: { count: i.count + 1 } })}>+</button></div>
    </div>)}
    <div className="row total"><h2>Total: {cart.data.totalCartPrice} EGP</h2>
      <button className="btn ghost" onClick={() => act('/cart', { method: 'DELETE' }).then(load)}>Clear cart</button>
      <Link className="btn" to={`/checkout/${cart.cartId || cart.data._id}`}>Checkout</Link></div>
  </>;
}

export function Wishlist() {
  const { wish } = useApp(); const [items, setItems] = useState(null);
  useEffect(() => { api('/wishlist').then((d) => setItems(d.data)).catch(() => setItems([])); }, [wish]);
  if (!items) return <p className="empty">Loading…</p>;
  return <><h1>Wishlist</h1>{items.length ? <div className="grid">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="empty">No saved products yet.</p>}</>;
}

export function Checkout() {
  const { cartId } = useParams(); const { refresh, say } = useApp();
  const [f, setF] = useState({ details: '', phone: '', city: '' }); const [pay, setPay] = useState('cash'); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (pay === 'cash') { await api(`/orders/${cartId}`, { method: 'POST', body: { shippingAddress: f } }); refresh(); setDone(true); }
      else { const d = await api(`/orders/checkout-session/${cartId}?url=${encodeURIComponent(location.origin)}`, { method: 'POST', body: { shippingAddress: f } }); location.href = d.session.url; }
    } catch (x) { say(x.message); }
    setBusy(false);
  };
  if (done) return <p className="empty">Order placed. <Link to="/orders">View your orders</Link></p>;
  return <form className="card form" onSubmit={submit}>
    <h1>Checkout</h1>
    <input placeholder="Address details" required value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} />
    <input placeholder="Phone" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
    <input placeholder="City" required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
    <label><input type="radio" checked={pay === 'cash'} onChange={() => setPay('cash')} /> Cash on delivery</label>
    <label><input type="radio" checked={pay === 'online'} onChange={() => setPay('online')} /> Pay online</label>
    <button className="btn" disabled={busy}>{pay === 'cash' ? 'Place order' : 'Continue to payment'}</button>
  </form>;
}

export function Orders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api(`/orders/user/${userId()}`).then(setOrders).catch(() => setOrders([])); }, []);
  if (!orders) return <p className="empty">Loading…</p>;
  const list = Array.isArray(orders) ? orders : orders.data || [];
  if (!list.length) return <p className="empty">No orders yet.</p>;
  return <><h1>Orders</h1>{list.map((o) => <div className="card" key={o._id}>
    <div className="row"><b>{new Date(o.createdAt).toLocaleDateString()}</b><span>{o.paymentMethodType} · {o.isPaid ? 'Paid' : 'Not paid'} · {o.isDelivered ? 'Delivered' : 'In progress'}</span><b>{o.totalOrderPrice} EGP</b></div>
    <div className="thumbs">{o.cartItems.map((i) => <img key={i._id} src={i.product.imageCover} alt={i.product.title} title={`${i.product.title} × ${i.count}`} />)}</div>
  </div>)}</>;
}
