import { useEffect, useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";

const links = [
  { label: "AWIM", href: "/awim" },
  { label: "Research", href: "/research" },
  { label: "Pricing", href: "/hub/#pilots" },
  { label: "Community", href: "/hub/#community" },
  { label: "Applications", href: "/ecosystem" },
  { label: "The Lab", href: "/about" },
];
export function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      className="lab-brand"
      title="DeepSynaps AI Lab home"
    >
      <img src="/deepsynaps-symbol.svg" width="42" height="42" alt="" />
      <span>
        <strong>DeepSynaps</strong>{" "}
        <small>AI LAB</small>
      </span>
    </Link>
  );
}
let checking: Promise<boolean> | undefined;
export function useHubSession() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const check = () => {
      checking ??= fetch("/.netlify/functions/member?action=me", {
      method: "POST", headers: {"Content-Type":"application/json"}, body: "{}",
      cache: "no-store", signal: AbortSignal.timeout(8000)
    }).then(r => r.json()).then(data => data.signedIn === true).catch(() => false).finally(() => { checking = undefined; });
      void checking.then(setActive);
    };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) check(); };
    void check();
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  return active;
}
export function Header() {
  const active = useHubSession();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (e.target instanceof Element && !e.target.closest(".lab-header")) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        document.querySelector<HTMLButtonElement>(".mobile-toggle")?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 961px)");
    const resize = () => setOpen(false);
    desktop.addEventListener("change", resize);
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      desktop.removeEventListener("change", resize);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="lab-header">
        <div className="lab-nav-inner">
          <Brand onNavigate={() => setOpen(false)} />
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="/hub/#workspace">AI Hub</a>
            {links.map((link) => (
              <NavLink reloadDocument={link.href.startsWith("/hub/")} key={link.label} to={link.href}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <a className="hub-entry" href={active ? "/hub/#workspace" : "/hub/#login"}>{active ? "My Hub" : "Sign in"}</a>
          <a href={active ? "/hub/#arena" : "/hub/#join"} className="lab-button header-cta">
            {active ? "Open Arena" : "Get started free"} <ArrowRight size={15} />
          </a>
          <button
            className="mobile-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <nav
            id="mobile-navigation"
            className="mobile-nav"
            aria-label="Mobile navigation"
          >
            <a href="/hub/#workspace" onClick={() => setOpen(false)}>AI Hub</a>
            {links.map((link) => (
              <Link reloadDocument={link.href.startsWith("/hub/")}
                key={link.label}
                to={link.href}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <a href={active ? "/hub/#workspace" : "/hub/#join"}>{active ? "My workspace" : "Get started free"}</a>
            <Link
              className="lab-button"
              to="/#collaborate"
              onClick={() => setOpen(false)}
            >
              Work with us <ArrowRight size={16} />
            </Link>
          </nav>
        )}
      </header>
    </>
  );
}
