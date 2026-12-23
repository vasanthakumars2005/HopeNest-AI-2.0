import Link from "next/link";

const categories = [
  {
    number: "01",
    title: "Community support",
    description: "Discover assistance programmes and local support resources.",
  },
  {
    number: "02",
    title: "Education",
    description: "Explore scholarships, learning resources and student opportunities.",
  },
  {
    number: "03",
    title: "Work & skills",
    description: "Find employment pathways, training and skill-building opportunities.",
  },
  {
    number: "04",
    title: "Public programmes",
    description: "Understand relevant schemes through clear summaries and source links.",
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="topbar">
        <Link className="brand" href="/" aria-label="HopeNest home">
          <span className="brand-mark">H</span>
          <span>HopeNest <span className="brand-light">AI 2.0</span></span>
        </Link>
        <nav aria-label="Main navigation">
          <a href="#discover">Discover</a>
          <a href="#principles">Our promise</a>
        </nav>
        <div className="nav-actions"><Link className="nav-login" href="/login">Sign in</Link><Link className="nav-cta" href="/register">Create account <span aria-hidden="true">↗</span></Link></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> A more connected community starts here</div>
          <h1>Find support.<br /><span>Discover possibility.</span></h1>
          <p className="hero-description">
            A thoughtful place to discover assistance, education, work and
            opportunities — with clearer information and sources you can trust.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" href="/opportunities">Explore what’s possible <span aria-hidden="true">↗</span></Link>
            <a className="text-link" href="#principles">How HopeNest works <span aria-hidden="true">→</span></a>
          </div>
          <p className="hero-note">Essential information should be easier for everyone to find.</p>
        </div>
        <div className="hero-art" aria-label="Illustration of a growing community">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun" />
          <div className="art-hill hill-back" />
          <div className="art-hill hill-front" />
          <div className="art-card card-top"><span className="mini-icon">✳</span><span>Room to grow</span></div>
          <div className="art-card card-bottom"><span className="mini-icon">↗</span><span>New paths ahead</span></div>
          <div className="art-stem"><i /><i /><i /><b /></div>
        </div>
      </section>

      <section className="trust-strip" id="principles">
        <div><span className="trust-symbol">◎</span><span><strong>Source-aware</strong><small>Know where information comes from</small></span></div>
        <div><span className="trust-symbol">⌁</span><span><strong>Human-centred</strong><small>People first, always</small></span></div>
        <div><span className="trust-symbol">◇</span><span><strong>Clear by design</strong><small>Less confusion, more confidence</small></span></div>
      </section>

      <section className="discover-section" id="discover">
        <div className="section-heading">
          <div><div className="eyebrow">A place to begin</div><h2>What are you looking for?</h2></div>
          <p>Explore useful starting points. More services will be added as they are built and verified.</p>
        </div>
        <div className="category-grid">
          {categories.map((category) => (
            <article className="category-card" key={category.number}>
              <span className="category-number">{category.number}</span>
              <div><h3>{category.title}</h3><p>{category.description}</p></div>
              <span className="card-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <a className="brand footer-brand" href="/"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></a>
        <p>Built around trust, access and opportunity.</p>
        <span className="footer-status"><span className="status-dot" /> Foundation in progress</span>
      </footer>
    </main>
  );
}
