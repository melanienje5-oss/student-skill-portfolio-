import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import Brand from "@/components/Brand";
import { trpc } from "@/lib/trpc";

function AuthShell({ children, register = false }: { children: ReactNode; register?: boolean }) {
  return <main className="auth-page"><div className="auth-aside"><Link href="/" className="auth-back"><ArrowLeft size={15} /> Back to home</Link><div className="auth-art"><div className="auth-art-index">SKILLFOLIO / 01</div><div className="auth-art-mark">S<span>.</span></div><p>“A clearer picture<br />of what you can do.”</p><span className="auth-art-footer">YOUR WORK, IN ONE PLACE</span></div></div><section className="auth-main"><div className="auth-top"><Brand /><span>{register ? "Already have an account?" : "New to Skillfolio?"} <Link href={register ? "/login" : "/register"}>{register ? "Log in" : "Create an account"}</Link></span></div><div className="auth-form-wrap">{children}</div><div className="auth-footnote"><LockKeyhole size={13} /> Your portfolio starts private. You decide when to share.</div></section></main>;
}

function PasswordInput({ label, value, onChange, autoComplete }: { label: string; value: string; onChange: (value: string) => void; autoComplete: string }) {
  const [visible, setVisible] = useState(false);
  return <label className="field"><span>{label}</span><div className="password-wrap"><input type={visible ? "text" : "password"} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} required minLength={8} /><button type="button" className="password-toggle" onClick={() => setVisible(current => !current)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>;
}

export function LoginPage() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const login = trpc.auth.login.useMutation();
  const utils = trpc.useUtils();
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    try { await login.mutateAsync({ email, password }); await utils.auth.me.invalidate(); setLocation("/dashboard"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn't log you in. Try again."); }
  }
  return <AuthShell><div className="auth-heading"><span className="section-kicker">YOUR WORK, YOUR SPACE</span><h1>Good to have<br /><em>you back.</em></h1><p>Sign in to pick up where you left off.</p></div><form className="auth-form" onSubmit={submit}>
    <label className="field"><span>Email address</span><div className="input-icon"><Mail size={16} /><input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="you@university.edu" required /></div></label>
    <PasswordInput label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
    {error && <div className="form-alert" role="alert">{error}</div>}
    <button className="button button-red auth-submit" type="submit" disabled={login.isPending}>{login.isPending ? "Signing in…" : "Log in"}<ArrowRight size={16} /></button>
  </form><p className="auth-small">By continuing, you agree to use Skillfolio as a space for your own student work.</p></AuthShell>;
}

export function RegisterPage() {
  const [, setLocation] = useLocation();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "", university: "", course: "" });
  const [error, setError] = useState("");
  const register = trpc.auth.register.useMutation();
  const utils = trpc.useUtils();
  const set = (field: keyof typeof form) => (value: string) => setForm(current => ({ ...current, [field]: value }));
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (form.password.length < 8) { setError("Use at least 8 characters for your password."); return; }
    if (form.password !== form.confirmPassword) { setError("Your passwords do not match."); return; }
    try { await register.mutateAsync(form); await utils.auth.me.invalidate(); setLocation("/dashboard"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "We couldn't create your account. Check the details and try again."); }
  }
  return <AuthShell register><div className="auth-heading"><span className="section-kicker">A GOOD PLACE TO BEGIN</span><h1>Make room for<br /><em>your work.</em></h1><p>Start a portfolio that grows with you.</p></div><form className="auth-form register-form" onSubmit={submit}>
    <label className="field"><span>Full name</span><div className="input-icon"><UserRound size={16} /><input value={form.fullName} onChange={event => set("fullName")(event.target.value)} autoComplete="name" placeholder="Your name" required minLength={2} maxLength={160} /></div></label>
    <label className="field"><span>Email address</span><div className="input-icon"><Mail size={16} /><input type="email" value={form.email} onChange={event => set("email")(event.target.value)} autoComplete="email" placeholder="you@university.edu" required /></div></label>
    <div className="field-grid"><label className="field"><span>University or institution</span><input value={form.university} onChange={event => set("university")(event.target.value)} autoComplete="organization" placeholder="University name" required maxLength={255} /></label><label className="field"><span>Course or programme</span><input value={form.course} onChange={event => set("course")(event.target.value)} placeholder="e.g. Product Design" required maxLength={255} /></label></div>
    <div className="field-grid"><PasswordInput label="Password" value={form.password} onChange={set("password")} autoComplete="new-password" /><PasswordInput label="Confirm password" value={form.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" /></div>
    <p className="password-hint">Use at least 8 characters.</p>
    {error && <div className="form-alert" role="alert">{error}</div>}
    <button className="button button-red auth-submit" type="submit" disabled={register.isPending}>{register.isPending ? "Creating your account…" : "Create your account"}<ArrowRight size={16} /></button>
  </form><p className="auth-small">Your portfolio starts private. Publish only when you’re ready.</p></AuthShell>;
}
