import { ArrowRight, ArrowUpRight, Award, BookOpen, BriefcaseBusiness, ChevronRight, CircleHelp, Copy, ExternalLink, FileBadge, FileText, LayoutDashboard, LogOut, Settings2, Sparkles, UserRound, Wrench } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import Brand from "@/components/Brand";
import { trpc } from "@/lib/trpc";
import { AchievementsSection, CertificatesSection, ProfileSection, ProjectsSection, SkillsSection } from "@/pages/ManageSections";

const navItems = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "profile", label: "My Profile", icon: UserRound },
  { key: "skills", label: "My Skills", icon: Wrench },
  { key: "projects", label: "My Projects", icon: BriefcaseBusiness },
  { key: "certificates", label: "Certificates", icon: FileBadge },
  { key: "achievements", label: "Achievements", icon: Award },
  { key: "portfolio", label: "My Portfolio", icon: BookOpen },
  { key: "settings", label: "Settings", icon: Settings2 },
];

function DashboardShell({ section, name, children, onLogout, loggingOut }: { section: string; name: string; children: ReactNode; onLogout: () => void; loggingOut: boolean }) {
  return <div className="dashboard-frame"><aside className="dashboard-sidebar"><Brand light /><span className="sidebar-kicker">STUDENT WORKSPACE</span><nav className="dash-nav" aria-label="Dashboard navigation">{navItems.map(item => { const Icon = item.icon; const active = item.key === section; return <Link key={item.key} href={item.key === "overview" ? "/dashboard" : `/dashboard/${item.key}`} className={`dash-nav-link ${active ? "active" : ""}`}><Icon size={17} /><span>{item.label}</span>{active && <span className="nav-indicator" />}</Link>; })}</nav><div className="sidebar-bottom"><div className="sidebar-profile"><span className="sidebar-avatar">{name.split(" ").map(word => word[0]).slice(0, 2).join("") || "S"}</span><div><b>{name}</b><span>Student account</span></div></div><button className="dash-logout" onClick={onLogout} disabled={loggingOut}><LogOut size={16} /> {loggingOut ? "Logging out…" : "Log out"}</button><span className="sidebar-version">SKILLFOLIO / 01.00</span></div></aside><main className="dashboard-main"><header className="dash-mobile-header"><Brand /><Link href="/" className="dash-home-link">View site <ArrowUpRight size={14} /></Link></header><div className="dash-content">{children}</div></main></div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: ReactNode; description?: string; action?: ReactNode }) {
  return <div className="dash-page-heading"><div><span className="section-kicker">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function Overview() {
  const query = trpc.dashboard.summary.useQuery();
  if (query.isLoading) return <div className="dash-loading">Gathering your portfolio…</div>;
  if (query.error || !query.data) return <div className="dash-error" role="alert">We couldn't load your dashboard. <button onClick={() => void query.refetch()}>Try again</button></div>;
  const data = query.data;
  const stats = [
    { label: "Skills", count: data.counts.skills, icon: Wrench, href: "/dashboard/skills", note: "What you bring" },
    { label: "Projects", count: data.counts.projects, icon: BriefcaseBusiness, href: "/dashboard/projects", note: "What you’ve made" },
    { label: "Certificates", count: data.counts.certificates, icon: FileBadge, href: "/dashboard/certificates", note: "Proof of practice" },
    { label: "Achievements", count: data.counts.achievements, icon: Award, href: "/dashboard/achievements", note: "Milestones reached" },
  ];
  return <>
    <div className="dash-date">STUDENT WORKSPACE <span /> YOUR PROGRESS, AT A GLANCE</div>
    <PageHeading eyebrow="OVERVIEW / 01" title={<>Good morning, <em>{data.user.name.split(" ")[0]}.</em></>} description={`${data.user.course} · ${data.user.university} — A little progress is still progress. Here’s where your portfolio stands.`} action={<Link href="/portfolio-preview" className="button button-dark button-small">Preview portfolio <ArrowUpRight size={15} /></Link>} />
    <div className="completion-card"><div className="completion-copy"><span className="section-kicker">PORTFOLIO COMPLETION</span><h2>{data.completion}<span>%</span></h2><p>A strong profile starts with a few details. Add pieces as you go.</p><Link className="text-link" href="/dashboard/profile">Continue your profile <ArrowRight size={15} /></Link></div><div className="completion-meter" style={{ background: `conic-gradient(#d63c35 ${data.completion * 3.6}deg, #dedbd4 0deg)` }}><div><b>{data.completion}%</b><span>COMPLETE</span></div></div><div className="completion-checklist"><div><span className="check-mark">{data.user.name ? "✓" : "01"}</span><span>Start with your profile<small>Name, study and a short bio</small></span><Link href="/dashboard/profile"><ChevronRight size={16} /></Link></div><div><span className="check-mark">{data.counts.skills ? "✓" : "02"}</span><span>Add what you know<small>Skills that show your range</small></span><Link href="/dashboard/skills"><ChevronRight size={16} /></Link></div><div><span className="check-mark">{data.counts.projects ? "✓" : "03"}</span><span>Share what you’ve made<small>Projects tell the story</small></span><Link href="/dashboard/projects"><ChevronRight size={16} /></Link></div></div></div>
    <div className="stats-grid">{stats.map(item => { const Icon = item.icon; return <Link href={item.href} className="stat-card" key={item.label}><div className="stat-top"><span>{item.label}</span><Icon size={17} /></div><strong>{String(item.count).padStart(2, "0")}</strong><div className="stat-bottom"><span>{item.note}</span><ArrowUpRight size={15} /></div></Link>; })}</div>
    <div className="quick-actions-row"><section className="quick-action-panel"><span className="section-kicker">A GOOD PLACE TO BEGIN</span><h2>Small steps.<br /><em>Real progress.</em></h2><p>Add one piece of work today, and see your portfolio take shape.</p><div><Link className="button button-red button-small" href="/dashboard/skills"><Wrench size={15} /> Add a skill</Link><Link className="button button-outline button-small" href="/dashboard/projects"><BriefcaseBusiness size={15} /> Add a project</Link></div></section><section className="overview-preview-card"><div className="overview-preview-icon"><FileText size={19} /></div><span className="section-kicker">YOUR PORTFOLIO</span><h3>A page of your own.</h3><p>Preview your work, adjust the details, then share it when it feels right.</p><Link className="text-link" href="/dashboard/portfolio">Manage your portfolio <ArrowRight size={15} /></Link></section></div>
    <div className="dash-footnote"><CircleHelp size={15} /> Your profile is private until you choose to publish your portfolio.</div>
  </>;
}

function PortfolioSettings() {
  const query = trpc.portfolio.preview.useQuery();
  const utils = trpc.useUtils();
  const publish = trpc.portfolio.setPublished.useMutation();
  const [copied, setCopied] = useState(false);
  async function toggle() {
    if (!query.data) return;
    try {
      const result = await publish.mutateAsync({ published: !query.data.profile.isPublished });
      await Promise.all([utils.portfolio.preview.invalidate(), utils.dashboard.summary.invalidate()]);
      if (result.published) setCopied(false);
    } catch { /* the mutation feedback remains visible below */ }
  }
  async function copyLink() {
    if (!query.data) return;
    const url = `${window.location.origin}/portfolio/${query.data.profile.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const input = document.getElementById("portfolio-share-link") as HTMLInputElement | null;
      input?.select();
      const copiedFallback = document.execCommand("copy");
      setCopied(copiedFallback);
      if (copiedFallback) window.setTimeout(() => setCopied(false), 2500);
    }
  }
  if (query.isLoading) return <div className="dash-loading">Loading portfolio settings…</div>;
  if (query.error || !query.data) return <div className="dash-error" role="alert">Sign in again to manage your portfolio. <Link href="/login">Log in</Link></div>;
  const profile = query.data.profile;
  const href = `/portfolio/${profile.slug}`;
  return <><PageHeading eyebrow="MY PORTFOLIO / 07" title={<>A page of <em>your own.</em></>} description="Preview privately. Publish only when you are ready to share." />
    <section className="publish-panel"><div className="publish-panel-top"><span className={`publish-status ${profile.isPublished ? "status-live" : "status-private"}`}><i />{profile.isPublished ? "PUBLISHED" : "PRIVATE"}</span><span className="section-kicker">UNIQUE PORTFOLIO LINK</span></div><h2>{profile.isPublished ? "Your work is out in the world." : "Your portfolio is yours to shape."}</h2><p>{profile.isPublished ? "Anyone with your portfolio link can see the work and profile details you have chosen to share." : "Only you can see your portfolio preview right now. Fill in a few details before you publish."}</p><div className="share-link-row"><input id="portfolio-share-link" value={`${window.location.origin}${href}`} readOnly aria-label="Portfolio public link" /><button className="button button-dark button-small" type="button" onClick={() => void copyLink()}><Copy size={14} />{copied ? "Link copied" : "Copy portfolio link"}</button></div>{!profile.isPublished && <div className="privacy-note"><CircleHelp size={15} /> Private contact details stay hidden unless you turn on public visibility in your profile.</div>}<div className="publish-actions"><button className={`button ${profile.isPublished ? "button-outline" : "button-red"}`} type="button" onClick={() => void toggle()} disabled={publish.isPending}>{publish.isPending ? "Saving…" : profile.isPublished ? "Unpublish portfolio" : "Publish portfolio"}<ArrowRight size={15} /></button><Link className="button button-outline" href="/portfolio-preview">Preview portfolio <ExternalLink size={15} /></Link></div>{publish.error && <div className="form-alert" role="alert">{publish.error.message}</div>}</section>
    <div className="portfolio-settings-columns"><section><span className="section-kicker">01 / YOUR PROFILE</span><h3>Make it feel like you.</h3><p>Add a bio, background, profile photo and control which contact details visitors can see.</p><Link className="text-link" href="/dashboard/profile">Edit profile <ArrowRight size={14} /></Link></section><section><span className="section-kicker">02 / YOUR WORK</span><h3>Show your story.</h3><p>Add skills, projects, certificates and achievements from the workspace menu.</p><Link className="text-link" href="/portfolio-preview">Open private preview <ArrowRight size={14} /></Link></section></div>
  </>;
}

function SettingsSection() {
  return <><PageHeading eyebrow="SETTINGS / 08" title={<>Your details, <em>your call.</em></>} description="Manage what goes into your profile and what visitors see." /><div className="settings-note-card"><div className="overview-preview-icon"><Settings2 size={19} /></div><div><span className="section-kicker">PROFILE & PRIVACY</span><h2>Control what you share.</h2><p>Your email address and professional contact are hidden on your public portfolio by default. Change visibility from your profile settings.</p><Link className="button button-dark button-small" href="/dashboard/profile">Open profile settings <ArrowRight size={15} /></Link></div></div><div className="settings-note-card"><div className="overview-preview-icon"><CircleHelp size={19} /></div><div><span className="section-kicker">ACCOUNT ACCESS</span><h2>Sign out when you’re done.</h2><p>Your account uses a secure session. Your portfolio records remain saved in the database when you log out.</p><span className="section-kicker">Student account · Private by default</span></div></div></>;
}

export default function DashboardPage() {
  const [location, setLocation] = useLocation();
  const section = location.split("/")[2] || "overview";
  const auth = trpc.auth.me.useQuery();
  const logout = trpc.auth.logout.useMutation();
  const utils = trpc.useUtils();
  useEffect(() => { if (!auth.isLoading && !auth.data) setLocation("/login"); }, [auth.isLoading, auth.data, setLocation]);
  async function signOut() { await logout.mutateAsync(); await utils.auth.me.invalidate(); setLocation("/"); }
  if (auth.isLoading || !auth.data) return <main className="dash-loading-screen"><Brand /><p>{auth.isLoading ? "Checking your session…" : "Taking you to sign in…"}</p></main>;
  let content: ReactNode;
  switch (section) {
    case "profile": content = <ProfileSection />; break;
    case "skills": content = <SkillsSection />; break;
    case "projects": content = <ProjectsSection />; break;
    case "certificates": content = <CertificatesSection />; break;
    case "achievements": content = <AchievementsSection />; break;
    case "portfolio": content = <PortfolioSettings />; break;
    case "settings": content = <SettingsSection />; break;
    default: content = <Overview />;
  }
  return <DashboardShell section={section} name={auth.data.name} onLogout={() => void signOut()} loggingOut={logout.isPending}>{content}</DashboardShell>;
}
