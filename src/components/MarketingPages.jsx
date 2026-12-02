import { Brand } from './SiteHeader.jsx';
const services = [
  ['Office cleaning', 'Workspaces, offices, and executive suites.', 'A clean, considered environment for the people who make your business work.', 'office'],
  ['Lobby & common areas', 'A welcoming first impression.', 'Care for high-traffic entrances, shared spaces, and the details your visitors notice.', 'lobby'],
  ['Restroom sanitization', 'Cleanliness in every detail.', 'Deep cleaning and disinfection for the spaces that require particular attention.', 'bathroom'],
  ['Apartment turnovers', 'Ready for a fresh beginning.', 'Detailed move-in and move-out cleaning for property managers and apartment communities.', 'apartment'],
  ['Deep cleaning', 'A more thorough kind of clean.', 'Restorative cleaning for floors, fixtures, and surfaces that need extra care.', 'detail'],
  ['Window cleaning', 'A clearer view.', 'Interior and exterior window cleaning. Quoted separately to suit your property.', 'windows'],
];
export function Invitation({ navigate }) {
  return <section className="invitation"><p className="eyebrow">Your space. Our attention to detail.</p><h2>A fresh start begins here.</h2><p>Complimentary walkthroughs & custom quotes.</p><a className="btn btn-primary" href="/quote" onClick={navigate}>Build Your Quote ↗</a></section>;
}
export function Home({ navigate }) {
  return <main id="main-content" tabIndex={-1}>
    <section className="landing-hero"><div className="hero-photo" role="img" aria-label="Refined modern interior with warm architectural lighting" />
      <div className="container landing-content"><p className="eyebrow">Commercial <span>│</span> Office <span>│</span> Corporate</p><Brand large />
        <div className="gold-rule" aria-hidden="true">✦</div><h1>Exceptional spaces.<br /><em>Impeccably cared for.</em></h1>
        <p className="landing-bio">Premium commercial cleaning and property care. From welcoming workspaces to move-in-ready apartments, YaquiFresh brings thoughtful attention to every detail.</p>
        <div className="hero-actions"><a className="btn btn-primary" href="/quote" onClick={navigate}>Get a Quote ↗</a><a className="text-link" href="/about" onClick={navigate}>Discover YaquiFresh →</a></div>
      </div><div className="hero-caption"><span>Clean spaces. Lasting impressions.</span><a href="#welcome">Explore below ↓</a></div>
    </section>
    <section id="welcome" className="container welcome-section"><div><p className="eyebrow">The YaquiFresh approach</p><h2>Care that shows.<br /><em>From the very first impression.</em></h2></div><div><p>We help businesses and property managers keep their spaces clean, welcoming, and ready for what comes next. Our services cover everyday shared spaces, detailed deep cleans, and apartment turnovers.</p><a className="text-link" href="/about" onClick={navigate}>About Us & Services →</a></div></section>
    <section className="container journey" aria-label="How it works">{[['01', 'Build your quote', 'Choose your apartment types, quantities, and additional services.'], ['02', 'Share the details', 'Review your estimate and send your property and contact information.'], ['03', 'We take it from here', 'YaquiFresh will contact you to confirm the scope and final pricing.']].map(([n, title, copy]) => <article key={n}><span className="step-number">{n}</span><h3>{title}</h3><p>{copy}</p></article>)}</section>
    <Invitation navigate={navigate} />
  </main>;
}
export function About({ navigate }) {
  return <main id="main-content" tabIndex={-1}><section className="container page-intro"><p className="eyebrow">About YaquiFresh</p><h1>Our care.<br /><em>Your first impression.</em></h1><p>YaquiFresh Cleaning Services LLC provides commercial cleaning and property care, with attention to the spaces people use every day. From offices and common areas to apartment turnovers, we help your property feel ready for its next chapter.</p></section>
    <section className="container services-section" aria-labelledby="services-heading"><div className="section-title"><h2 id="services-heading">Our services</h2><span>Considered care, throughout your property</span></div><div className="services-grid">{services.map(([title, subtitle, copy, image], i) => <article className="service-card" key={title}><div className={`service-image service-${image}`}><img src={`/images/${image}.jpg`} alt="" loading="lazy" /><span>0{i + 1}</span></div><div className="service-copy"><h3>{title}</h3><p className="service-subtitle">{subtitle}</p><p>{copy}</p></div></article>)}</div></section>
    <div className="container scope-note"><p>Our instant quote builder is designed for apartment turnovers. For offices, shared spaces, and other commercial services, contact us for a custom quote.</p><a className="text-link" href="/contact" onClick={navigate}>Discuss your property →</a></div><Invitation navigate={navigate} /></main>;
}
export function Contact({ navigate }) {
  return <main id="main-content" tabIndex={-1} className="container contact-page"><section className="contact-intro"><p className="eyebrow">Here when you need us</p><h1>Let’s talk<br /><em>about your space.</em></h1><p>Have a question or need a custom commercial quote? We’d be happy to hear from you.</p><div className="gold-rule" aria-hidden="true">✦</div><p className="contact-footnote">Already submitted a quote? YaquiFresh will reach out to discuss your property and confirm the details.</p></section><section className="contact-details" aria-label="Contact options"><a href="tel:+19712031765"><span className="eyebrow">Call us</span><strong>(971) 203-1765</strong><span aria-hidden="true">↗</span></a><a href="mailto:yaquifresh@gmail.com"><span className="eyebrow">Email us</span><strong>yaquifresh@gmail.com</strong><span aria-hidden="true">↗</span></a><div className="contact-quote"><p className="eyebrow">Planning an apartment turnover?</p><h2>Your estimate is a few steps away.</h2><p>Build your quote online, then let us take care of the follow-up.</p><a className="btn btn-primary" href="/quote" onClick={navigate}>Get a Quote ↗</a></div></section></main>;
}
