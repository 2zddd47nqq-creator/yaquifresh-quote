import { Brand } from './SiteHeader.jsx';
export default function SiteFooter({ navigate }) {
  return <footer className="site-footer"><div className="container footer-inner">
    <a className="brand" href="/" onClick={navigate} aria-label="YaquiFresh home"><Brand /></a>
    <p>Premium commercial cleaning<br />& property care.</p>
    <div><a href="tel:+19712031765">(971) 203-1765</a><a href="mailto:yaquifresh@gmail.com">yaquifresh@gmail.com</a></div>
    <a href="/contact" onClick={navigate}>Contact Us ↗</a>
  </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} YaquiFresh Cleaning Services LLC</span><span>Thoughtful care. Exceptional spaces.</span></div></footer>;
}
