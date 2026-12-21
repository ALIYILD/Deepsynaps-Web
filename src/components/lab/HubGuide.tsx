import { useEffect, useState } from "react";
import { Activity, ArrowRight, ArrowUpRight, Award, Braces, ChartNoAxesCombined, CircleUserRound, Cpu, Fingerprint, KeyRound, Layers, Network, Orbit, Brain, Workflow, HeartPulse, Scan, Radio, Users } from "lucide-react";
import "./HubGuide.css";

const groups = ["Core intelligence", "Brain & health", "Applications", "Model variants"];
const cards = [
  [
    [Orbit, "awim", "AWIM", "Research prototype", "The Adaptive World Intelligence Model explores how an AI system can predict the next sensor reading and learn from prediction errors."],
    [Cpu, "annx", "ANN-X", "Research prototype", "Small agents learn from their own observations. Researchers test which connections help the agents share what they learn."],
    [Network, "nerve", "NERVE", "Research prototype", "Coordinates specialist agents and retrieves relevant memories so they can compare predictions when a familiar signal returns."],
    [Layers, "aslim", "ASLIM", "Research programme", "Tracks evidence across experiments, including the resources each approach used and whether it passed its evaluation."]
  ],
  [
    [Brain, "deepbrain", "DeepBrain AI", "Early CPU tests", "Explores how to represent and decode brain signals. The smallest test model has passed a CPU check. Larger configurations await training."],
    [HeartPulse, "deepmed", "DeepMed", "Research platform", "Studies medical reasoning using structured scoring criteria. Small synthetic tests check that the training process works."],
    [Workflow, "clinicalos", "Clinical Intelligence OS", "Clinician oversight", "Brings measurements such as EEG, imaging and lab results into a clinical review workflow. Hub access does not include patient records."],
    [Scan, "deeptwin", "DeepTwin", "Research capability", "Combines observations about the brain, biology, body and mind to explore hypothetical scenarios for research."]
  ],
  [
    [Cpu, "perfflux", "PerfFlux", "GPU cost simulator", "Change GPU hours, hourly rates and assumed efficiency gains to estimate potential savings. The calculator uses your assumptions."],
    [CircleUserRound, "deeplife", "DeepLife OS", "Personal agent preview", "Meet Orla and see how a personal assistant could coordinate specialist agents across daily tasks and projects."],
    [Activity, "dci", "DeepSynaps Concussion Intelligence", "Synthetic prototype", "Follow an example journey from an athlete’s symptom report to clinician review using synthetic information."],
    [Radio, "niraxx", "Niraxx PBM Intelligence", "Research concept", "Explore how connected wearables could record sessions and observations for photobiomodulation research."]
  ]
] as const;

type Entry = {id:string; name:string; category:string; status:string; scope:string};
function Variants() {
  const [entries, setEntries] = useState<Entry[]>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/hub/catalogue.json", {signal:controller.signal}).then(r=>r.json())
      .then(data=>setEntries(data.entries.filter((entry:Entry)=>!cards.slice(0,2).flat().some(c=>c[1]===entry.id))))
      .catch(()=>{if(!controller.signal.aborted)setEntries([])});
    return ()=>controller.abort();
  }, []);
  if (!entries?.length) return <p role="status">{entries ? "Open the full catalogue below for variant details." : "Loading model variants…"}</p>;
  return <div className="guide-variants">{entries.map(entry=>
    <a key={entry.id} href={"/hub/#models/"+entry.id}>
      <div><strong>{entry.name}</strong><small>{entry.category} · {entry.scope}</small></div>
      <span>{entry.status} <ArrowUpRight size={16}/></span>
    </a>)}</div>;
}

type Engine = {
  score: (setup:Setup)=>number;
  simulate: (setup:Setup)=>{rows:{prediction:number;target:number}[]};
};
type Setup = {task:number;agents:number;rate:number;memory:number};
function Experiment() {
  const [engine,setEngine]=useState<Engine>();
  const [memory,setMemory]=useState(50);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const url="/hub/sensor.mjs";
    import(/* @vite-ignore */ url).then(setEngine).catch(()=>setError(true));
  },[]);
  const setup={task:1,agents:3,rate:30,memory};
  const rows=engine?.simulate(setup).rows ?? [];
  const line=(key:"prediction"|"target")=>rows.map((row,i)=>[i*3,90-row[key]*68].join(",")).join(" ");
  return <div className="guide-experiment">
    <div className="guide-top"><span>Intelligence Arena</span><small>Sample setup</small></div>
    <h3>Can a learner remember?</h3>
    <p>The signal reverses, then returns. Change how much the learner remembers and watch its recall score.</p>
    <div className="guide-metric"><label htmlFor="memory-demo">Memory · {memory}%</label>
      <output aria-live="polite">{engine?engine.score(setup).toFixed(3):"—"} <small>/ 100</small></output></div>
    <input id="memory-demo" type="range" min="0" max="100" step="25" value={memory} onChange={e=>setMemory(Number(e.target.value))} disabled={!engine}/>
    {error?<p>Preview unavailable. Open the Arena to try this setup.</p>:<>
      <svg role="img" aria-label="Synthetic sensor target and prediction over 180 steps" viewBox="0 0 540 180">
        <path d="M0 90H540M180 0V180M360 0V180" stroke="#334769" strokeDasharray="5 4"/>
        <polyline fill="none" stroke="#bb9aff" strokeWidth="2" points={line("target")}/>
        <polyline fill="none" stroke="#48efd2" strokeWidth="1.8" points={line("prediction")}/>
      </svg>
      <div className="guide-phases"><span>Learn</span><span>Reverse</span><span>Recall</span></div>
      <p className="guide-key"><span>● Target</span> <span>● Prediction</span></p>
    </>}
    <p>Synthetic data · One example shown. The score averages four trials.</p>
    <a className="card-link" href={"/hub/#arena/1-3-30-"+memory}>Try this setup in the Arena <ArrowRight size={16}/></a>
  </div>;
}
const tools = [
  [ChartNoAxesCombined,"Arena & saved runs","Resume your settings across devices, compare scores and post a setup to the leaderboard."],
  [CircleUserRound,"Contributor profile","Review your best results and export a summary. Your alias stays in your browser."],
  [Award,"Practice rewards","Beat a baseline and submit your setup for a verified badge. Badges have no cash value."],
  [KeyRound,"API keys & credits","Track calls, set daily limits and manage DS Signal keys. Predictions are free."],
  [Braces,"Developer Studio","Build a request and explore the examples for your own integration."],
  [Users,"Team planner","Share selected experiments by invitation. Your budget plan stays on this device."]
] as const;

export function HubGuide({active}:{active:boolean}) {
  const [group,setGroup]=useState(0);
  return <div className="hub-guide">
    <section className="lab-container" id="explore">
      <span className="lab-eyebrow">DeepSynaps models & applications</span>
      <h2>What can you try today?</h2>
      <div className="guide-signal">
        <Activity size={32}/><div><small>Live · Free prediction API</small><h3>DS Signal</h3>
        <p>Start with a sample trace in Signal Studio. Change the readings and see what the predictor expects next. Sign in for an API key to use it in your own code.</p></div>
        <a className="lab-button" href="/hub/#signal">Try DS Signal <ArrowRight size={16}/></a>
      </div>
      <div className="guide-switch" role="group" aria-label="Browse the catalogue">
        {groups.map((name,i)=><button key={name} aria-pressed={group===i} onClick={()=>setGroup(i)}>{name}</button>)}
      </div>
      <p>{[
        "Meet the four research projects behind our approach to sensor learning. Public demos use simulations.",
        "Explore how these projects use brain signals and clinical observations. The Hub provides no diagnosis or treatment advice.",
        "Explore product previews and research concepts. Each product has its own access requirements.",
        "Browse test models, planned configurations and external research candidates. These entries are unavailable for live inference."
      ][group]}</p>
      {group===3?<Variants/>:<div className="guide-grid">{cards[group].map(([Icon,id,name,status,copy])=>
        <a key={id} href={"/hub/#"+(group===2?"applications/":"models/")+id}>
          <div className="guide-top"><Icon size={25}/><small>{status}</small><ArrowUpRight size={18}/></div>
          <h3>{name}</h3><p>{copy}</p>
        </a>)}</div>}
      <div className="guide-links"><a href="/hub/#models">Full model catalogue ↗</a><a href="/hub/#playground">Public playground ↗</a><a href="/hub/#clients">Python & JavaScript ↗</a></div>
    </section>
    <section className="lab-container" id="workspace-preview">
      <span className="lab-eyebrow"><Fingerprint size={17}/> Inside the AI Hub</span>
      <h2>Your dashboard after sign-in</h2>
      <p>Try a sample experiment here without an account. Your private dashboard opens with your most recent setups, or a first challenge if you’re new.</p>
      <div className="guide-demo"><Experiment/><div className="guide-tools">
        {tools.map(([Icon,name,copy])=><div key={name}><Icon size={21}/><div><h3>{name}</h3><p>{copy}</p></div></div>)}
      </div></div>
      <div className="guide-links">
        <a className="lab-button" href={active?"/hub/#workspace":"/hub/#join"}>{active?"Open my workspace":"Create free account"} <ArrowRight size={16}/></a>
        {!active&&<a href="/hub/#login">Sign in ↗</a>}
        <a href="/hub/#bounties">Community bounties ↗</a><a href="/hub/#pilots">Pricing & pilots ↗</a>
      </div>
    </section>
  </div>;
}
