import React, { useEffect, useMemo, useState } from "react";
import { supabase, isConfigured } from "./supabase";
import { TreePine, LogOut, Plus, RefreshCw, UserRound, Wallet, CalendarDays, TrendingUp } from "lucide-react";

const peso = (n) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(Number(n || 0));
const dateLabel = (s) => s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [investments, setInvestments] = useState([]);
  const [selected, setSelected] = useState("");
  const [updates, setUpdates] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [investorEmail, setInvestorEmail] = useState("");
  const [capital, setCapital] = useState("1000");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0,10));
  const [days, setDays] = useState("30");
  const [rate, setRate] = useState("10");
  const [updateDay, setUpdateDay] = useState("1");
  const [updateAmount, setUpdateAmount] = useState("3.33");
  const [updateDate, setUpdateDate] = useState(new Date().toISOString().slice(0,10));
  const [updateMemo, setUpdateMemo] = useState("");

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); setInvestments([]); return; }
    loadProfile();
  }, [session?.user?.id]);

  async function loadProfile() {
    setLoading(true); setError("");
    const { data, error: e } = await supabase.from("profiles").select("id,email,role").eq("id", session.user.id).single();
    if (e) setError(e.message); else setProfile(data);
    setLoading(false);
  }

  useEffect(() => { if (profile) loadData(); }, [profile?.id, profile?.role]);

  async function loadData() {
    setLoading(true); setError("");
    let q = supabase.from("investments").select("id,investor_id,capital,return_rate,term_days,start_date,status,profiles(email)").order("created_at", { ascending: false });
    const { data, error: e } = await q;
    if (e) setError(e.message);
    else {
      setInvestments(data || []);
      const first = data?.[0]?.id || "";
      setSelected((old) => data?.some(x => x.id === old) ? old : first);
    }
    if (profile.role === "admin") {
      const { data: p, error: pe } = await supabase.from("profiles").select("id,email").order("email");
      if (pe) setError(pe.message); else setProfiles(p || []);
    }
    setLoading(false);
  }

  useEffect(() => { if (selected) loadUpdates(selected); else setUpdates([]); }, [selected]);

  async function loadUpdates(id) {
    const { data, error: e } = await supabase.from("daily_updates").select("*").eq("investment_id", id).order("day_number");
    if (e) setError(e.message); else setUpdates(data || []);
  }

  async function signIn(e) {
    e.preventDefault(); setAuthBusy(true); setError(""); setNotice("");
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (e1) setError(e1.message);
    setAuthBusy(false);
  }

  async function signOut() { await supabase.auth.signOut(); setProfile(null); setSession(null); }

  async function addInvestment(e) {
    e.preventDefault(); setError(""); setNotice("");
    const investor = profiles.find(p => p.email?.toLowerCase() === investorEmail.trim().toLowerCase());
    if (!investor) { setError("No registered account found for that email. Create/invite the investor in Supabase Authentication first."); return; }
    const { error: e1 } = await supabase.from("investments").insert({
      investor_id: investor.id, capital: Number(capital), return_rate: Number(rate),
      term_days: Number(days), start_date: startDate, status: "active"
    });
    if (e1) setError(e1.message);
    else { setNotice("Investment record added."); setShowAdd(false); setInvestorEmail(""); await loadData(); }
  }

  async function addDailyUpdate(e) {
    e.preventDefault(); setError(""); setNotice("");
    const { error: e1 } = await supabase.from("daily_updates").upsert({
      investment_id: selected, day_number: Number(updateDay), update_date: updateDate,
      amount: Number(updateAmount), memo: updateMemo.trim() || null
    }, { onConflict: "investment_id,day_number" });
    if (e1) setError(e1.message);
    else { setNotice("Daily report saved."); setUpdateMemo(""); await loadUpdates(selected); }
  }

  const current = investments.find(x => x.id === selected);
  const totalReturn = current ? Number(current.capital) * Number(current.return_rate) / 100 : 0;
  const accumulated = updates.reduce((s, x) => s + Number(x.amount || 0), 0);
  const latestDay = updates.reduce((m, x) => Math.max(m, Number(x.day_number)), 0);
  const total = Number(current?.capital || 0) + accumulated;

  if (!isConfigured) return <Shell><div className="setup"><TreePine size={40}/><h1>MONEY TREE</h1><h2>Investor Portal setup</h2><p>Connect your Supabase project to activate secure email-and-password login and private investor reports.</p><ol><li>Create a free project at <a href="https://supabase.com" target="_blank" rel="noreferrer">Supabase</a>.</li><li>Run the <b>supabase-setup.sql</b> file included in this download in Supabase SQL Editor.</li><li>Copy your Project URL and publishable/anon key into a new <code>.env</code> file using <code>.env.example</code>.</li><li>Run <code>npm install</code> and <code>npm run dev</code>, or deploy the project to Vercel.</li></ol><p className="muted">Your admin email is configured in the SQL setup: Vajerriluz@gmail.com. Do not share passwords or service-role keys.</p></div></Shell>;

  if (!session) return <Shell><form className="login panel" onSubmit={signIn}><div className="brand"><TreePine size={42}/><div><h1>MONEY TREE</h1><span>INVESTOR PORTAL</span></div></div><h2>Welcome back</h2><p className="muted">Sign in to view your private investor report.</p><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>{error && <p className="error">{error}</p>}<button disabled={authBusy}>{authBusy ? "Signing in…" : "Log in"}</button><p className="tiny">Investor accounts are created by the administrator.</p></form></Shell>;

  if (loading && !profile) return <Shell><p className="muted">Loading your account…</p></Shell>;

  return <Shell><header className="top"><div className="brand smallbrand"><TreePine size={34}/><div><h1>MONEY TREE</h1><span>INVESTOR PORTAL</span></div></div><div className="user"><span>{session.user.email}</span><button className="outline" onClick={signOut}><LogOut size={16}/> Log out</button></div></header>
    <main>
      <div className="welcome"><div><p className="eyebrow">{profile?.role === "admin" ? "ADMIN DASHBOARD" : "INVESTOR DASHBOARD"}</p><h2>{profile?.role === "admin" ? "Manage investor reports" : "Your investment overview"}</h2></div><button className="outline" onClick={loadData}><RefreshCw size={16}/> Refresh</button></div>
      {error && <p className="error">{error}</p>}{notice && <p className="notice">{notice}</p>}
      {profile?.role === "admin" && <div className="adminbar"><p>Admin access: you can add investment records and publish daily updates.</p><button onClick={()=>setShowAdd(!showAdd)}><Plus size={16}/> Add investor record</button></div>}
      {showAdd && profile?.role === "admin" && <form className="panel formgrid" onSubmit={addInvestment}><h3>New investor record</h3><label className="wide">Investor email (must already have an account)<select required value={investorEmail} onChange={e=>setInvestorEmail(e.target.value)}><option value="">Choose investor</option>{profiles.filter(p=>p.role!=="admin").map(p=><option key={p.id} value={p.email}>{p.email}</option>)}</select></label><label>Capital (₱)<input type="number" min="1" step="0.01" value={capital} onChange={e=>setCapital(e.target.value)}/></label><label>Proposed return (%)<input type="number" min="0" step="0.01" value={rate} onChange={e=>setRate(e.target.value)}/></label><label>Term (days)<input type="number" min="1" value={days} onChange={e=>setDays(e.target.value)}/></label><label>Start date<input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)}/></label><div className="wide actions"><button type="submit">Save investor record</button><button type="button" className="outline" onClick={()=>setShowAdd(false)}>Cancel</button></div></form>}
      {investments.length === 0 ? <div className="panel empty"><Wallet size={32}/><h3>No investment records yet</h3><p className="muted">{profile?.role === "admin" ? "Create an investor account in Supabase Authentication, then add their investment record here." : "Your administrator has not added an investment report yet."}</p></div> : <>
        <div className="selector panel"><label>Investor report<select value={selected} onChange={e=>setSelected(e.target.value)}>{investments.map(i=><option key={i.id} value={i.id}>{profile?.role==="admin" ? (i.profiles?.email || "Investor") : "My investment"} — {peso(i.capital)}</option>)}</select></label></div>
        {current && <><section className="stats">
          <Stat icon={<Wallet/>} label="Capital" value={peso(current.capital)}/>
          <Stat icon={<TrendingUp/>} label="Proposed return" value={`${Number(current.return_rate)}% · ${peso(totalReturn)}`}/>
          <Stat icon={<CalendarDays/>} label="Progress" value={`${latestDay} / ${current.term_days} days`}/>
          <Stat icon={<UserRound/>} label="Accumulated proposed amount" value={peso(accumulated)}/>
        </section>
        <section className="panel report"><div className="reporthead"><div><p className="eyebrow">INVESTMENT REPORT</p><h3>{profile?.role==="admin" ? current.profiles?.email : "Your account"}</h3></div><span className="status">{current.status}</span></div><div className="details"><div><span>Start date</span><b>{dateLabel(current.start_date)}</b></div><div><span>Term</span><b>{current.term_days} days</b></div><div><span>Capital</span><b>{peso(current.capital)}</b></div><div><span>Projected total</span><b>{peso(Number(current.capital)+totalReturn)}</b></div></div>
          <h3>Daily updates</h3>{updates.length ? <div className="tablewrap"><table><thead><tr><th>Day</th><th>Date</th><th>Daily amount</th><th>Accumulated</th><th>Update</th></tr></thead><tbody>{updates.map((u,i)=><tr key={u.id}><td>{u.day_number}</td><td>{dateLabel(u.update_date)}</td><td>{peso(u.amount)}</td><td>{peso(updates.slice(0,i+1).reduce((s,x)=>s+Number(x.amount||0),0))}</td><td>{u.memo || "—"}</td></tr>)}</tbody></table></div> : <p className="muted">No daily updates have been published yet.</p>}
        </section>
        {profile?.role === "admin" && <form className="panel formgrid" onSubmit={addDailyUpdate}><h3 className="wide">Publish / edit daily update</h3><label>Day number<input type="number" min="1" max={current.term_days} required value={updateDay} onChange={e=>setUpdateDay(e.target.value)}/></label><label>Date<input type="date" required value={updateDate} onChange={e=>setUpdateDate(e.target.value)}/></label><label>Daily amount (₱)<input type="number" min="0" step="0.01" required value={updateAmount} onChange={e=>setUpdateAmount(e.target.value)}/></label><label className="wide">Message (optional)<input value={updateMemo} onChange={e=>setUpdateMemo(e.target.value)} placeholder="Daily report update"/></label><div className="wide"><button type="submit">Save daily update</button></div><p className="tiny wide">Saving the same day number again edits that day's report.</p></form>}</>}
      </>}
    </main><footer>GROW TOGETHER. EARN TOGETHER.</footer></Shell>;
}

function Stat({icon,label,value}) { return <div className="panel stat"><div className="staticon">{icon}</div><span>{label}</span><b>{value}</b></div>; }
function Shell({children}) { return <div className="app"><div className="container">{children}</div></div>; }
