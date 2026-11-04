import { Link } from "wouter";

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="Skillfolio home">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span className="brand-name">skillfolio<span className="brand-period">.</span></span>
    </Link>
  );
}
