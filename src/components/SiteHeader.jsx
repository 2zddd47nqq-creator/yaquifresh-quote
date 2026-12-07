import { useState } from 'react';
export function Brand({ large = false }) {
  return <span className={`brand-lockup${large ? ' brand-large' : ''}`}><img className="brand-logo" src="/images/yaquifresh-yf.png" alt="" width="180" height="180" /><span className="brand-name">YaquiFresh<small>Cleaning Services LLC</small></span></span>;
}
export default function SiteHeader({ path, navigate }) {
  const [open, setOpen] = useState(false);
  function link(event) { navigate(event); setOpen(false); }
  return <header className="site-header"><div className="container header-inner">
    <a className="brand" href="/" onClick={link} aria-label="YaquiFresh home"><Brand /></a>
    <button className="menu-toggle" aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? 'Close ✕' : 'Menu ☰'}</button>
    <nav id="main-navigation" className={`site-nav${open ? ' nav-open' : ''}`} aria-label="Main" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <a href="/" onClick={link} aria-current={path === '/' ? 'page' : undefined}>Home</a>
      <a href="/about" onClick={link} aria-current={path === '/about' ? 'page' : undefined}>About Us & Services</a>
      <a className="contact-link" href="/contact" onClick={link} aria-current={path === '/contact' ? 'page' : undefined}>Contact</a>
      <a className="btn btn-primary" href="/quote" onClick={link} aria-current={path === '/quote' ? 'page' : undefined}>Get a Quote ↗</a>
    </nav>
  </div></header>;
}
