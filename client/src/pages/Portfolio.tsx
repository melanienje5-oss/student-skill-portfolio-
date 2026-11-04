import { ArrowLeft, ArrowUpRight, BadgeCheck, BookOpen, BriefcaseBusiness, CalendarDays, Download, ExternalLink, Mail, MapPin, Share2, Sparkles } from "lucide-react";
import { Link, useRoute } from "wouter";
import Brand from "@/components/Brand";
import { trpc } from "@/lib/trpc";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/routers";

type PortfolioData = inferRouterOutputs<AppRouter>["portfolio"]["preview"];

function PortfolioDocument({ data, preview = false }: { data: PortfolioData; preview?: boolean }) {
  const profile = data.profile;
  const projects = data.projects ?? [];
  const skills = data.skills ?? [];
  const certificates = data.certificates ?? [];
  const achievements = data.achievements ?? [];
  const initials = (data.user.name || "Student").split(" ").map(part => part[0]).slice(0, 2).join("");
  return <div className={`portfolio-document ${preview ? "portfolio-document-preview" : ""}`}>
    {preview && <div className="preview-banner"><span><Sparkles size={14} /> PRIVATE PREVIEW</span><span>Only you can see this view. Publish when you’re ready.</span><Link href="/dashboard/portfolio">Manage publishing <ArrowUpRight size={14} /></Link></div>}
    <header className="portfolio-nav"><Brand /><span className="portfolio-nav-note">A student portfolio</span>{preview ? <Link href="/dashboard/portfolio" className="button button-dark button-small">Back to dashboard <ArrowUpRight size={14} /></Link> : <Link href="/" className="portfolio-powered">MADE WITH <b>SKILLFOLIO</b></Link>}</header>
    <main>
      <section className="portfolio-hero"><div className="portfolio-hero-copy"><span className="section-kicker">{data.user.university || "UNIVERSITY STUDENT"}{data.user.course ? ` / ${data.user.course.toUpperCase()}` : ""}</span><h1>{data.user.name}<span className="portfolio-period">.</span></h1><p className="portfolio-role">{data.user.course || "Student"}{profile.yearOfStudy ? ` · ${profile.yearOfStudy}` : ""}</p><p className="portfolio-bio">{profile.bio || "A short introduction will appear here when this student adds a profile bio."}</p><div className="portfolio-contact">{profile.location && <span><MapPin size={14} />{profile.location}</span>}{profile.email && <a href={`mailto:${profile.email}`}><Mail size={14} />{profile.email}</a>}{profile.professionalContact && <a href={profile.professionalContact.startsWith("http") ? profile.professionalContact : `https://${profile.professionalContact}`} target="_blank" rel="noreferrer"><ExternalLink size={14} />Contact</a>}</div></div><div className="portfolio-portrait">{profile.photoUrl ? <img src={profile.photoUrl} alt={data.user.name} /> : <span>{initials || "S"}</span>}<span className="portrait-caption">PROFILE / {profile.yearOfStudy || "STUDENT"}</span><span className="portrait-corner" /></div><div className="portfolio-hero-index">PORTFOLIO / 001</div></section>
      <section className="portfolio-section education-section"><div className="portfolio-section-label"><span>01</span><span>BACKGROUND</span></div><div className="portfolio-section-body"><h2>Learning and<br /><em>looking forward.</em></h2><p>{profile.education || `${data.user.course || "University studies"}${data.user.university ? ` at ${data.user.university}` : ""}.`}</p><div className="education-meta"><BookOpen size={15} />{data.user.university || "Education"}<span>·</span>{data.user.course || "Programme of study"}</div></div></section>
      <section className="portfolio-section projects-section"><div className="portfolio-section-label"><span>02</span><span>SELECTED WORK</span></div><div className="portfolio-section-body"><div className="portfolio-section-heading"><h2>Projects <em>and practice.</em></h2><span>{String(projects.length).padStart(2, "0")} PIECES</span></div>{projects.length ? <div className="portfolio-project-grid">{projects.map(project => <article className="portfolio-project" key={project.id}><div className="portfolio-project-image">{project.imageUrl ? <img src={project.imageUrl} alt="" /> : <div className="project-placeholder"><BriefcaseBusiness size={27} /><span>PROJECT / {String(project.id).padStart(2, "0")}</span></div>}</div><div className="work-meta"><span>{project.completedAt || "PROJECT"}</span><span>{(project.technologies || "").split(",").filter(Boolean).slice(0, 2).join(" · ")}</span></div><h3>{project.title}</h3><p>{project.description}</p>{project.contribution && <div className="project-contribution"><b>CONTRIBUTION</b><p>{project.contribution}</p></div>}{project.projectUrl && <a className="feature-link" href={project.projectUrl} target="_blank" rel="noreferrer">View project <ArrowUpRight size={14} /></a>}</article>)}</div> : <div className="portfolio-empty"><span>THE WORK WILL GROW HERE</span><p>No projects have been added yet.</p></div>}</div></section>
      <section className="portfolio-section skills-section"><div className="portfolio-section-label"><span>03</span><span>WHAT I BRING</span></div><div className="portfolio-section-body"><div className="portfolio-section-heading"><h2>Skills, in <em>practice.</em></h2><span>{String(skills.length).padStart(2, "0")} SKILLS</span></div>{skills.length ? <div className="portfolio-skills">{skills.map(skill => <article key={skill.id}><span className="skill-category">{skill.category}</span><h3>{skill.name}</h3>{skill.description && <p>{skill.description}</p>}{skill.proficiency && <span className="skill-level">{skill.proficiency}</span>}</article>)}</div> : <div className="portfolio-empty"><span>THE NEXT SKILL STARTS HERE</span><p>No skills have been added yet.</p></div>}</div></section>
      <section className="portfolio-lower-grid"><div className="portfolio-section"><div className="portfolio-section-label"><span>04</span><span>CERTIFICATES</span></div><div className="portfolio-section-body"><h2>Proof of <em>practice.</em></h2>{certificates.length ? <div className="portfolio-credentials">{certificates.map(certificate => <article key={certificate.id}><BadgeCheck size={18} /><div><h3>{certificate.title}</h3><p>{certificate.organization} · {certificate.dateReceived}</p>{certificate.description && <p>{certificate.description}</p>}{certificate.documentUrl && <a href={certificate.documentUrl} target="_blank" rel="noreferrer"><Download size={13} /> View certificate</a>}</div></article>)}</div> : <div className="portfolio-empty"><span>A RECORD OF WHAT YOU’VE LEARNED</span><p>No certificates added yet.</p></div>}</div></div><div className="portfolio-section"><div className="portfolio-section-label"><span>05</span><span>ACHIEVEMENTS</span></div><div className="portfolio-section-body"><h2>Small wins.<br /><em>Big meaning.</em></h2>{achievements.length ? <div className="portfolio-credentials">{achievements.map(item => <article key={item.id}><CalendarDays size={18} /><div><h3>{item.title}</h3><p>{item.date}{item.organization ? ` · ${item.organization}` : ""}</p><p>{item.description}</p></div></article>)}</div> : <div className="portfolio-empty"><span>MARK THE MILESTONES</span><p>No achievements added yet.</p></div>}</div></div></section>
    </main>
    <footer className="portfolio-footer"><Brand /><span>{data.user.name} · {data.user.university || "Student portfolio"}</span><Link href={preview ? "/dashboard/portfolio" : "/"}>Back to {preview ? "your portfolio settings" : "Skillfolio"} <ArrowUpRight size={14} /></Link></footer>
  </div>;
}

function LoadState({ message }: { message: string }) { return <main className="portfolio-state"><Brand /><p>{message}</p></main>; }

export function PublicPortfolioPage() {
  const [, params] = useRoute("/portfolio/:slug");
  const query = trpc.portfolio.publicBySlug.useQuery({ slug: params?.slug ?? "" }, { enabled: !!params?.slug, retry: false });
  if (query.isLoading) return <LoadState message="Opening this portfolio…" />;
  if (query.error || !query.data) return <main className="portfolio-state"><Brand /><span className="section-kicker">PORTFOLIO NOT AVAILABLE</span><h1>This page isn’t<br /><em>published.</em></h1><p>This portfolio may be private, unpublished or the link may have changed.</p><Link className="button button-dark" href="/explore">Explore portfolios <ArrowUpRight size={15} /></Link></main>;
  return <PortfolioDocument data={query.data} />;
}

export function PortfolioPreviewPage() {
  const query = trpc.portfolio.preview.useQuery();
  if (query.isLoading) return <LoadState message="Preparing your private preview…" />;
  if (query.error || !query.data) return <main className="portfolio-state"><Brand /><span className="section-kicker">PRIVATE PREVIEW</span><h1>Sign in to preview<br /><em>your portfolio.</em></h1><Link className="button button-red" href="/login">Log in <ArrowUpRight size={15} /></Link></main>;
  return <PortfolioDocument data={query.data} preview />;
}
