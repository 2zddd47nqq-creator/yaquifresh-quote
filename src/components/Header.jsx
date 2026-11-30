export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top">
          <svg
            className="brand-icon"
            viewBox="0 0 24 24"
            width="22"
            height="22"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M10 2l1.9 5.6a4 4 0 0 0 2.5 2.5L20 12l-5.6 1.9a4 4 0 0 0-2.5 2.5L10 22l-1.9-5.6a4 4 0 0 0-2.5-2.5L0 12l5.6-1.9a4 4 0 0 0 2.5-2.5L10 2z"
              transform="translate(1 0) scale(0.82) translate(0 2.6)"
            />
            <path
              fill="currentColor"
              d="M19.5 1l.8 2.2a1.6 1.6 0 0 0 1 1L23.5 5l-2.2.8a1.6 1.6 0 0 0-1 1L19.5 9l-.8-2.2a1.6 1.6 0 0 0-1-1L15.5 5l2.2-.8a1.6 1.6 0 0 0 1-1L19.5 1z"
            />
          </svg>
          <span>Yaquifresh Cleaning</span>
        </a>

        <nav className="site-nav" aria-label="Main">
          <a href="#top" aria-current="page">
            Get a quote
          </a>
          <a href="#included">What's included</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  );
}
