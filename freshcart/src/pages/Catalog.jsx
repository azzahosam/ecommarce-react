import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../App.jsx';

export function useGet(path) {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { setD(null); setErr(''); api(path).then(setD).catch((e) => setErr(e.message)); }, [path]);
  return { d, err };
}
const State = ({ d, err }) => err ? <p className="err">{err}</p> : !d ? <p className="empty">Loading…</p> : null;

export function ProductCard({ p }) {
  const { addToCart, toggleWish, wish } = useApp();
  return (
    <div className="card prod">
      <Link to={`/products/${p.id}`}><img src={p.imageCover} alt={p.title} loading="lazy" />
        <small>{p.category?.name}</small><h3>{p.title.split(' ').slice(0, 4).join(' ')}</h3></Link>
      <div className="row"><b>{p.price} EGP</b><span>★ {p.ratingsAverage}</span></div>
      <div className="row">
        <button className="btn" onClick={() => addToCart(p.id)}>Add to cart</button>
        <button className="btn ghost" aria-label="Wishlist" onClick={() => toggleWish(p.id)}>{wish.includes(p.id) ? '♥' : '♡'}</button>
      </div>
    </div>
  );
}
const Grid = ({ items }) => items.length ? <div className="grid">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="empty">Nothing here yet.</p>;
const Tiles = ({ items, base }) => <div className="grid tiles">{items.map((x) => <Link key={x._id} to={`${base}/${x._id}`} className="card tile"><img src={x.image} alt={x.name} /><h3>{x.name}</h3></Link>)}</div>;

export function Home() {
  const p = useGet('/products?limit=8'), c = useGet('/categories'), b = useGet('/brands');
  return <>
    <section className="hero"><h1>Groceries, electronics and more, delivered.</h1><Link className="btn" to="/products">Shop all products</Link></section>
    <h2>Categories</h2>{c.d ? <Tiles items={c.d.data.slice(0, 6)} base="/categories" /> : <State {...c} />}
    <h2>Featured products</h2>{p.d ? <Grid items={p.d.data} /> : <State {...p} />}
    <h2>Brands</h2>{b.d ? <Tiles items={b.d.data.slice(0, 6)} base="/brands" /> : <State {...b} />}
  </>;
}

function Paged({ filter = '' }) {
  const [page, setPage] = useState(1); const [q, setQ] = useState('');
  const { d, err } = useGet(`/products?page=${page}&limit=12${filter}`);
  if (!d) return <State d={d} err={err} />;
  const items = d.data.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()));
  const pages = d.metadata?.numberOfPages || 1;
  return <>
    <input className="search" placeholder="Search this page…" value={q} onChange={(e) => setQ(e.target.value)} />
    <Grid items={items} />
    <div className="pager">
      <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  </>;
}
export const Products = () => <><h1>Products</h1><Paged /></>;

export function ProductDetails() {
  const { id } = useParams(); const { addToCart, toggleWish, wish } = useApp(); const { d, err } = useGet(`/products/${id}`);
  const [img, setImg] = useState(null);
  if (!d) return <State d={d} err={err} />;
  const p = d.data;
  return <div className="detail">
    <div><img className="big" src={img || p.imageCover} alt={p.title} />
      <div className="thumbs">{[p.imageCover, ...p.images].map((s) => <img key={s} src={s} alt="" onClick={() => setImg(s)} />)}</div></div>
    <div><h1>{p.title}</h1><p>{p.description}</p>
      <p><Link to={`/categories/${p.category?._id}`}>{p.category?.name}</Link> · <Link to={`/brands/${p.brand?._id}`}>{p.brand?.name}</Link></p>
      <p>★ {p.ratingsAverage} ({p.ratingsQuantity} reviews) · {p.quantity} in stock</p>
      <h2>{p.price} EGP</h2>
      <div className="row"><button className="btn" onClick={() => addToCart(p.id)}>Add to cart</button>
        <button className="btn ghost" onClick={() => toggleWish(p.id)}>{wish.includes(p.id) ? '♥ Saved' : '♡ Save'}</button></div></div>
  </div>;
}

export function Brands() { const { d, err } = useGet('/brands'); return <><h1>Brands</h1>{d ? <Tiles items={d.data} base="/brands" /> : <State d={d} err={err} />}</>; }
export function Categories() { const { d, err } = useGet('/categories'); return <><h1>Categories</h1>{d ? <Tiles items={d.data} base="/categories" /> : <State d={d} err={err} />}</>; }

export function BrandDetails() {
  const { id } = useParams(); const { d, err } = useGet(`/brands/${id}`);
  if (!d) return <State d={d} err={err} />;
  return <><div className="head"><img src={d.data.image} alt="" /><h1>{d.data.name}</h1></div><Paged key={id} filter={`&brand=${id}`} /></>;
}
export function CategoryDetails() {
  const { id } = useParams(); const { d, err } = useGet(`/categories/${id}`); const s = useGet(`/categories/${id}/subcategories`);
  if (!d) return <State d={d} err={err} />;
  return <><div className="head"><img src={d.data.image} alt="" /><h1>{d.data.name}</h1></div>
    {s.d && <p>{s.d.data.map((x) => <span className="chip" key={x._id}>{x.name}</span>)}</p>}
    <Paged key={id} filter={`&category[in]=${id}`} /></>;
}
