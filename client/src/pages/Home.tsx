import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, CircleDot, Compass, Layers3, LockKeyhole, Sparkles } from "lucide-react";
import { Link } from "wouter";
import Brand from "@/components/Brand";
import { trpc } from "@/lib/trpc";

const projects = [
  { number: "01", title: "Campus routes, reimagined.", tag: "PRODUCT DESIGN", image: "/manus-storage/async-images/WMzSwLbHbrzLxx4A1txofU/image-2.webp", className: "preview-route" },
  { number: "02", title: "A more thoughtful campus.", tag: "DATA & CLIMATE", image: "/manus-storage/async-images/WMzSwLbHbrzLxx4A1txofU/image-3.webp", className: "preview-sustain" },
  { number: "03", title: "Culture, in a new edition.", tag: "VISUAL DESIGN", image: "/manus-storage/async-images/WMzSwLbHbrzLxx4A1txofU/image-4.webp", className: "preview-editorial" },
];

export default function Home() {
  const { data: currentUser } = trpc.auth.me.useQuery();
  const startUrl = currentUser ? "/dashboard" : "/register";
  return (
    <div className="landing">
      <header className="site-header">
        <div className="nav-wrap">
          <Brand />
          <nav className="main-nav" aria-label="Main navigation">
            <a className="nav-active" href="/">Home</a>
            <Link href="/about">About</Link>
            <Link href="/explore">Explore portfolios <ArrowUpRight size={13} /></Link>
          </nav>
          <div className="nav-actions">
            <Link className="nav-login" href={currentUser ? "/dashboard" : "/login"}>{currentUser ? "Dashboard" : "Log in"}</Link>
            <Link className="button button-dark button-small" href={startUrl}>{currentUser ? "My portfolio" : "Get started"}<ArrowRight size={15} /></Link>
          </div>
        </div>
      </header>

      <main>
        <section className="hero section-shell">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-mark" /> A portfolio that moves with you</div>
            <h1>Your skills<br />deserve to<br /><em>be seen.</em></h1>
            <p className="hero-lede">The work you do in and beyond the classroom says a lot. Bring your projects, skills and milestones together—and give them a place to speak for themselves.</p>
            <div className="hero-actions">
              <Link className="button button-red" href={startUrl}>Build your portfolio <ArrowRight size={17} /></Link>
              <Link className="text-link" href="/explore">Explore portfolios <ArrowUpRight size={15} /></Link>
            </div>
            <div className="hero-note"><span className="avatars"><i>AL</i><i>JM</i><i>RK</i></span><span>A clearer picture of what you can do.</span></div>
          </div>
          <div className="hero-visual">
            <div className="hero-frame"><img src="/manus-storage/async-images/WMzSwLbHbrzLxx4A1txofU/image-1.webp" alt="A university student building a portfolio on a laptop in a modern learning studio" /></div>
            <div className="image-index"><span>FIELD NOTE 001</span><span>UNIVERSITY / EVERYWHERE</span></div>
            <div className="floating-portfolio-card">
              <div className="floating-top"><span className="mini-symbol">sf</span><span>STUDENT PORTFOLIO <span className="live-dot" /></span></div>
              <div className="floating-person"><div className="avatar-large">AO</div><div><strong>Amara Okafor</strong><span>Product design · Year 3</span></div></div>
              <div className="floating-rule" />
              <div className="floating-bottom"><span><b>08</b> skills</span><span><b>04</b> projects</span><ArrowUpRight size={15} /></div>
            </div>
            <span className="hero-corner hero-corner-tl" /><span className="hero-corner hero-corner-br" />
          </div>
          <div className="hero-side-note"><span>01 — 04</span><span>YOUR WORK, IN ONE PLACE</span></div>
        </section>

        <section className="intro-band" id="about">
          <div className="section-shell intro-grid">
            <span className="section-kicker">A little more than a CV</span>
            <p>Your degree is one part of your story. <em>Show the whole picture:</em> what you can do, what you’ve made, and what you’re becoming.</p>
            <a href="#features" className="round-arrow" aria-label="Explore features"><ArrowDownRight /></a>
          </div>
        </section>

        <section className="section-shell features-section" id="features">
          <div className="section-heading-row"><div><span className="section-kicker">Thoughtfully brought together</span><h2>Everything you’ve done.<br /><em>One place to see it.</em></h2></div><p className="section-intro">From a new skill to a finished project, keep the work you’re proud of organized and ready to share.</p></div>
          <div className="features-layout">
            <article className="feature-featured"><div className="feature-number">01 / MAKE IT YOURS</div><div className="feature-icon dark-icon"><Layers3 size={21} /></div><h3>A profile with a point of view.</h3><p>Bring your background, education and ambitions into focus with a profile that sounds like you.</p><Link href={startUrl} className="feature-link">Shape your profile <ArrowRight size={15} /></Link><div className="feature-monogram">S<span>.</span></div></article>
            <div className="feature-stack">
              <article className="feature-row"><div className="feature-icon red-icon"><Sparkles size={19} /></div><div><span className="feature-number">02 / THE WORK</span><h3>Projects, with context.</h3><p>Show what you made, the tools you used and the part you played.</p></div><ArrowUpRight className="feature-arrow" size={18} /></article>
              <article className="feature-row"><div className="feature-icon pale-icon"><Compass size={19} /></div><div><span className="feature-number">03 / YOUR PROGRESS</span><h3>More than the finished thing.</h3><p>Keep your skills, certificates and milestones within reach.</p></div><ArrowUpRight className="feature-arrow" size={18} /></article>
              <article className="feature-row"><div className="feature-icon pale-icon"><LockKeyhole size={19} /></div><div><span className="feature-number">04 / YOUR CALL</span><h3>Share when you’re ready.</h3><p>Preview privately, then publish a link when it feels right.</p></div><ArrowUpRight className="feature-arrow" size={18} /></article>
            </div>
          </div>
        </section>

        <section className="work-section">
          <div className="section-shell">
            <div className="section-heading-row work-heading"><div><span className="section-kicker">Made along the way</span><h2>Good work deserves<br /><em>a good frame.</em></h2></div><Link className="text-link" href="/explore">Explore portfolios <ArrowUpRight size={15} /></Link></div>
            <div className="work-grid">{projects.map(project => <article className={`work-card ${project.className}`} key={project.number}><Link href="/explore" className="work-image"><img src={project.image} alt="" /><span className="work-arrow"><ArrowUpRight size={18} /></span></Link><div className="work-meta"><span>{project.tag}</span><span>{project.number} / 03</span></div><h3>{project.title}</h3></article>)}</div>
            <div className="sample-note"><CircleDot size={12} /><span>Sample work preview · Explore published student portfolios</span></div>
          </div>
        </section>

        <section className="steps-section section-shell">
          <div className="steps-intro"><span className="section-kicker">A simple way to start</span><h2>One step at<br /><em>a time.</em></h2><p>Start with what you have. Add the rest as you go.</p><Link className="button button-red" href={startUrl}>Make your portfolio <ArrowRight size={16} /></Link></div>
          <div className="step-list"><article><span>01</span><div><h3>Set down the essentials</h3><p>Add a short introduction, your course and the things you’re learning.</p></div><Check size={17} /></article><article><span>02</span><div><h3>Bring your work together</h3><p>Add projects, skills, certificates and achievements as they happen.</p></div><Check size={17} /></article><article><span>03</span><div><h3>Share it your way</h3><p>Preview your page, choose what to show, then publish your link.</p></div><Check size={17} /></article></div>
        </section>

        <section className="closing-cta"><div className="section-shell closing-inner"><span className="section-kicker">Your next step, in focus</span><h2>Start with the work<br />you’re <em>proud of.</em></h2><Link href={startUrl} className="button button-light">Create your free portfolio <ArrowRight size={17} /></Link><span className="cta-index">S / 01</span></div></section>
      </main>
      <footer className="site-footer"><div className="section-shell footer-top"><Brand /><span>Make space for your work.</span><nav><Link href="/about">About</Link><Link href="/explore">Explore portfolios</Link><Link href="/register">Get started</Link></nav></div><div className="section-shell footer-bottom"><span>© 2026 Skillfolio. Made for the work ahead.</span><span>STUDENT SKILL PORTFOLIO PLATFORM <span className="footer-dot">●</span></span></div></footer>
    </div>
  );
}
