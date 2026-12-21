import Customer from "@/pages/Customer";
import { useEffect } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactWidget } from "@/components/ContactWidget";
import Consultations from "@/pages/Consultations";
import Academy from "@/pages/Academy";
import Privacy from "@/pages/Privacy";
import {
  AILabHome,
  ResearchPage,
  LearningPage,
  EcosystemPage,
  NervePage,
  LabAbout,
  ProductPage,
  NotFound,
} from "@/pages/AILab";
import { BlogsPage, BlogArticlePage } from "@/pages/Blogs";
import AwimPage from "@/pages/Awim";
import AwimSimulator from "@/pages/AwimSimulator";
import "./lab.css";
import catalogue from "./data/search.json";
const pages: Record<string, string[]> = catalogue;

function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const [label,description] = pages[path] || ["Page unavailable","Explore the DeepSynaps AI Lab."];
    const url = "https://deepsynaps.ai" + path;
    document.title = label + " | DeepSynaps AI Lab";
    const article = path.startsWith("/blogs/");
    const fields = {title:document.title,description,url,type:article?"article":"website"};
    for (const [key,value] of Object.entries(fields)) {
      document.querySelectorAll(`meta[property="og:${key}"],meta[name="twitter:${key}"],meta[name="${key}"]`).forEach(el => el.setAttribute("content", value));
    }
    const schema = document.getElementById("page-schema");
    if (schema) {
      const base = JSON.parse(schema.textContent || "{}");
      schema.textContent = JSON.stringify({...base, "@type":article?"Article":"WebPage", name:label, url, description,
        headline:article?label:undefined, author:article?base.publisher:undefined});
    }
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = url;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (hash) {
      const oldAnchors: Record<string, string> = {
        "os-preview": "ecosystem",
        "lab-preview": "research",
        "academy-preview": "ecosystem",
        services: "collaborate",
      };
      const id = hash.slice(1);
      const target = document.getElementById(oldAnchors[id] || id);
      if (target) {
        target.scrollIntoView({
          behavior: reducedMotion ? "instant" : "smooth",
          block: "start",
        });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  return null;
}
function App() {
  return (
    <div className="min-h-screen bg-ds-bg relative">
      <RouteEffects />
      <Header />
      <main id="main-content" className="relative z-[1]" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<AILabHome />} />
          <Route path="/research" element={<ResearchPage />} />
          <Route
            path="/research/adaptive-learning"
            element={<LearningPage />}
          />
          <Route path="/nerve" element={<NervePage />} />
          <Route path="/awim" element={<AwimPage />} />
          <Route path="/awim/simulator" element={<AwimSimulator />} />
          <Route path="/blogs" element={<BlogsPage />} />
          <Route path="/blogs/:slug" element={<BlogArticlePage />} />
          <Route path="/ecosystem" element={<EcosystemPage />} />
          <Route path="/ecosystem/:slug" element={<ProductPage />} />
          <Route
            path="/lab/chip-design"
            element={<Navigate to="/ecosystem/chip-design" replace />}
          />
          <Route path="/about" element={<LabAbout />} />
          <Route path="/academy" element={<Academy />} />
          <Route path="/consultations" element={<Consultations />} />
          <Route path="/terms" element={<Customer page="terms" />} />
          <Route path="/support" element={<Customer page="support" />} />
          <Route path="/status" element={<Customer page="status" />} />
          <Route path="/refunds" element={<Customer page="refunds" />} />
          <Route path="/acceptable" element={<Customer page="acceptable" />} />
          <Route path="/processing" element={<Customer page="processing" />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <ContactWidget />
    </div>
  );
}
export default App;
