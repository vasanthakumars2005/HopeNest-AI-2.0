import Link from "next/link";

const paths = [
  { icon: "♡", title: "Community support", detail: "Find guidance, assistance and people ready to help." },
  { icon: "✧", title: "Education", detail: "Explore learning, scholarships and new skills." },
  { icon: "↗", title: "Work & opportunity", detail: "Discover pathways towards your next step." },
];

export default function HomePage() {
  return (
    <main className="welcome-page">
      <header className="welcome-header">
        <Link className="welcome-brand" href="/" aria-label="HopeNest home">
          <span className="welcome-brand-mark"><span>⌂</span></span>
          <span>HopeNest <small>AI 2.0</small></span>
        </Link>
        <nav className="welcome-nav" aria-label="Main navigation">
          <a href="#what-you-can-find">Explore</a>
          <a href="#our-promise">Our promise</a>
        </nav>
        <div className="welcome-actions">
          <Link className="welcome-signin" href="/login">Sign in</Link>
          <Link className="welcome-create" href="/register">Create account <span>↗</span></Link>
        </div>
      </header>

      <section className="welcome-hero">
        <div className="welcome-copy">
          <div className="welcome-eyebrow"><span /> A PLACE TO FIND YOUR NEXT STEP</div>
          <h1>A little hope.<br /><em>A world of possibility.</em></h1>
          <p>Welcome to a calmer, clearer place to discover support, learning and opportunities. Whatever your next step looks like, you can begin here.</p>
          <div className="welcome-hero-actions">
            <Link className="welcome-primary" href="/register">Create your account <span>→</span></Link>
            <Link className="welcome-secondary" href="/login">I already have an account</Link>
          </div>
          <div className="welcome-reassurance"><span>✓</span> A simple place to begin, built around people.</div>
        </div>

        <div className="welcome-visual" aria-label="A welcoming home nestled in a peaceful evening landscape">
          <div className="welcome-sky-glow" />
          <div className="welcome-moon" />
          <div className="welcome-star star-a">·</div><div className="welcome-star star-b">·</div><div className="welcome-star star-c">·</div>
          <div className="welcome-hill hill-far" />
          <div className="welcome-hill hill-near" />
          <div className="welcome-home-shadow" />
          <div className="welcome-house">
            <div className="welcome-roof" />
            <div className="welcome-house-body">
              <div className="welcome-window window-left" /><div className="welcome-window window-right" />
              <div className="welcome-door"><span /></div>
            </div>
            <div className="welcome-house-step" />
          </div>
          <div className="welcome-tree tree-left"><i /><i /><i /><b /></div>
          <div className="welcome-tree tree-right"><i /><i /><i /><b /></div>
          <div className="welcome-visual-caption"><span className="caption-home">⌂</span><span><strong>A place to begin again</strong><small>Support · Growth · Possibility</small></span></div>
        </div>
        <div className="welcome-bottom-note"><span>HOPE NEST / COMMUNITY PLATFORM</span><span>EVERY JOURNEY STARTS SOMEWHERE</span></div>
      </section>

      <section className="welcome-paths" id="what-you-can-find">
        <div className="welcome-section-heading">
          <div><span>YOUR JOURNEY, YOUR PACE</span><h2>What can you find here?</h2></div>
          <p>Start with what matters today. Explore useful resources in one thoughtful space.</p>
        </div>
        <div className="welcome-path-grid">
          {paths.map((path) => <article className="welcome-path-card" key={path.title}>
            <span className="welcome-path-icon">{path.icon}</span><h3>{path.title}</h3><p>{path.detail}</p><span className="welcome-path-arrow">↗</span>
          </article>)}
        </div>
      </section>

      <section className="welcome-promise" id="our-promise">
        <span className="welcome-promise-mark">⌂</span>
        <div><strong>People first. Progress at your pace.</strong><p>Clear information, thoughtful design and a welcoming place to take your next step.</p></div>
        <Link href="/register">Begin with HopeNest <span>→</span></Link>
      </section>

      <footer className="welcome-footer">
        <Link className="welcome-brand" href="/"><span className="welcome-brand-mark"><span>⌂</span></span><span>HopeNest <small>AI 2.0</small></span></Link>
        <span>Built around trust, access and opportunity.</span>
        <span>© 2026 HopeNest AI 2.0</span>
      </footer>
    </main>
  );
}
