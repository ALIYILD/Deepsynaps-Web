import { useState, useEffect } from "react";
import { CONTACT } from "@/config/contact";
import { ArrowRight, LifeBuoy, Radio, ShieldCheck } from "lucide-react";
import "./customer.css";

const policies = {
  terms: ["AI Hub terms of use", [
    ["Free research beta", "DeepSynaps offers educational demonstrations, a numeric prediction API and synthetic challenges. Live features are labelled in the catalogue. Research entries and simulations are not promises of model access, accuracy or future release."],
    ["Accounts and access", "Keep your sign-in credentials and API keys private. Revoke exposed keys immediately. Only share workspace information you have permission to share. We may restrict abusive traffic or suspend affected features for safety or maintenance."],
    ["Your contributions", "You retain your rights in content you supply. Only submit material you can authorise us to review and reproduce for evaluation. Posted Arena settings and scores are public. Sending a proposal does not grant us commercial training rights or guarantee acceptance, payment or publication."],
    ["Clinical and commercial limits", "Do not use Hub output for diagnosis, treatment, return-to-play decisions or safety-critical control. Clinical products, private deployments, commercial licences and paid pilots require separate agreements."],
    ["Leaving the beta", "Export your work before closing your account. Account deletion is available in Account & keys. The beta can change or end. Your statutory rights remain unaffected."]
  ]],
  acceptable: ["Acceptable use", [
    ["Use synthetic or authorised non-sensitive data", "Keep patient information, identifiable recordings, credentials and confidential business data out of the Hub. Use public or synthetic samples for shared experiments."],
    ["Protect others", "Do not impersonate others, attempt unauthorised access, overload services, manipulate rankings, or submit unlawful or harmful material. Respect API limits and dataset licences."],
    ["Report a concern", "Send the affected page, time and a short description to support. Do not include passwords, API keys, full sensor traces or medical data."]
  ]],
  refunds: ["Payments, cancellations and refunds", [
    ["Free access", "Registration and DS Signal predictions are free. No card is needed. The Hub does not sell credits or subscriptions during this beta. Estimates and enquiries create no payment obligation. Test balances and badges have no cash value."],
    ["Pilot proposals", "You can withdraw an enquiry by emailing us. Before a paid project begins, agree the deliverables, price, currency, tax, compute costs, milestones, cancellation and refund terms in writing. No savings are guaranteed."],
    ["Questions about a charge", "Contact support with the date, amount and invoice reference. Never send a full card number. Any applicable statutory cancellation and refund rights remain in force."]
  ]],
  processing: ["Business data processing", [
    ["Before sharing data", "Use only synthetic or authorised non-sensitive examples in this beta. For work involving personal data, contact us first to define the roles of the parties and arrange a separate data processing agreement where required."],
    ["Project assessment", "Describe the purpose, data categories, affected groups, duration and location requirements without sending records. The agreement should address documented instructions, confidentiality, security, subprocessors, transfers, incident reporting, rights requests, audits and deletion or return of data."],
    ["Request an agreement", "Use the support contact below with the subject Data processing agreement. This page explains the process and does not constitute an executed agreement."]
  ]]
} as const;

const pages = {terms:"Terms",acceptable:"Acceptable use",refunds:"Refunds",processing:"Business data",support:"Help centre",status:"Service status",privacy:"Privacy"};
type Page = Exclude<keyof typeof pages,"privacy">;
const checks = [
  ["Catalogue","/hub/catalogue.json"],
  ["Public leaderboard","/.netlify/functions/arena?task=1"],
  ["Account service","/.netlify/functions/member?action=me"],
  ["DS Signal prediction","/.netlify/functions/signal"]
];
type Snapshot={at:number;results:{ok:boolean;ms:number}[]};
function Status(){
  const [history,setHistory]=useState<Snapshot[]>([]);
  const [note,setNote]=useState("Loading service history…");
  useEffect(()=>{
    fetch("/.netlify/functions/hub-health").then(r=>r.json()).then(data=>{
      if(!Array.isArray(data.history))throw Error();
      setHistory(data.history);
      setNote("No hourly checks have been recorded in the past day.");
    }).catch(()=>setNote("Recent history unavailable."));
  },[]);
  const [result,setResult]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [stamp,setStamp]=useState("");
  async function run(){
    setBusy(true);
    setResult([]);
    const outcomes=await Promise.all(checks.map(async ([,path],i)=>{
      try{
        const r=await fetch(path,{cache:"no-store",signal:AbortSignal.timeout(12000),...(i>=2?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(i===3?{samples:[0,1,2,3,4,5,4,3,2,1]}:{})}:{})});
        const d=await r.json();
        const ok=i===0?d.entries?.length>0:i===1?Array.isArray(d.entries):i===2?typeof d.signedIn==="boolean":Number.isFinite(d.next);
        return r.ok&&ok?"Passed":"Check failed";
      }catch{return "Unreachable"}
    }));
    setResult(outcomes);setStamp(new Date().toLocaleString());setBusy(false);
  }
  return <><p>Check the services from this browser using a synthetic signal. These checks do not test passkey registration or guarantee continuous availability.</p>
  <article aria-live="polite">{checks.map(([name],i)=><div className="health-row" key={name}>{name}<strong>{busy?"Checking…":result[i]||"Unchecked"}</strong></div>)}{!busy&&stamp&&<p>Last check · {stamp}</p>}</article>
  <button className="lab-button" disabled={busy} onClick={run}>{busy?"Checking…":"Run checks"} <Radio size={18}/></button>
  <article><h2>Hourly checks over the last day</h2>
  {history.length?<><p>Latest sample · {new Date(history[0].at).toLocaleString()}</p>
  {checks.map(([name],i)=><div key={name} className="health-row">{name}<span>{history.filter(h=>h.results[i]?.ok).length} of {history.length} passed</span></div>)}
  <details><summary>Check times and recorded responses</summary>{history.map(h=><p key={h.at}>{new Date(h.at).toLocaleTimeString()} · {checks.map(([name],i)=>name+" "+(h.results[i]?.ok?h.results[i].ms+" ms":"failed")).join(" · ")}</p>)}</details></>:<p>{note}</p>}</article></>
}
function Support(){
  const [tr,setTr]=useState(false);
  return <><button className="card-link" onClick={()=>setTr(!tr)}>{tr?"English":"Türkçe"}</button>
  <div lang={tr?"tr":"en"}>
  <article><h2>{tr?"İlk denemeniz":"Your first experiment"}</h2>
  <p>{tr?"Belleği değiştirin, sonucu karşılaştırın ve ayarlarınızı kaydetmek için giriş yapın.":"Adjust the memory slider on the homepage. Open the same experiment in the Arena, sign in and save it. Your workspace will show the saved setup."}</p>
  <a href="/#workspace-preview">{tr?"Denemeyi aç":"Start the example"} ↗</a></article>
  <article><h2>{tr?"Hesap erişimi":"Trouble signing in?"}</h2><p>{tr?"Geçiş anahtarınızı sakladığınız cihazı veya parola yöneticisini kullanın. Yeni bir hesap eski çalışmalarınızı geri getirmez.":"Use the device or password manager that holds your passkey. If you use a synced passkey, check the same password manager on another device. Creating a new account will not restore prior work. Support cannot bypass passkey verification."}</p>
  <a href="/hub/#login">{tr?"Giriş yap":"Sign in"} ↗</a></article>
  <article><h2>{tr?"API erişimi":"API access"}</h2><p>{tr?"Anahtarları yalnızca sunucunuzda saklayın. Açığa çıkan anahtarı hemen iptal edin.":"Create a key in Account & keys and keep it on your server. For a 401 response, check the key and expiry. For 429, pause before retrying and check your account limit. Revoke exposed keys immediately."}</p>
  <a href="/hub/#clients">{tr?"Kod örnekleri":"Code examples"} ↗</a></article></div></>
}
export default function Customer({page}:{page:Page}){
  const policy=page==="support"||page==="status"?null:policies[page];
  return <section className="customer-page">
    <span className="lab-eyebrow"><ShieldCheck size={17}/> DeepSynaps AI Hub · Free beta</span>
    <h1>{policy?.[0]||pages[page]}</h1>
    <nav aria-label="Customer resources">{Object.entries(pages).map(([path,label])=><a key={path} href={"/"+path} aria-current={page===path?"page":undefined}>{label}</a>)}</nav>
    {page==="status"?<Status/>:page==="support"?<Support/>:policy?.[1].map(([title,text])=><article key={title}><h2>{title}</h2><p>{text}</p></article>)}
    <article><h2><LifeBuoy size={21}/> Support and complaints</h2><p>{CONTACT.org} · {CONTACT.basedIn}</p><a href={"mailto:"+CONTACT.email+"?subject=DeepSynaps%20Hub%20support"}>{CONTACT.email}</a><p>Include the page and what went wrong. Keep medical data and credentials out of your message.</p>
    <a href="/hub/#pilots">Explore business pilots <ArrowRight size={15}/></a></article>
  </section>
}
