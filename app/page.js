'use client';

import { useEffect, useMemo, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  PieChart, Pie, Cell, LineChart, Line
} from "recharts";

function money(n) {
  return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n);
}

function Card({title,value,sub}) {
  return <div className="card">
    <div className="muted">{title}</div>
    <div className="big">{money(value)}</div>
    <div className="small">{sub}</div>
  </div>;
}

function ConnectButton({onConnected}) {
  const [token,setToken]=useState(null);
  const [loading,setLoading]=useState(false);

  async function createToken() {
    setLoading(true);
    const r=await fetch("/api/plaid/create-link-token",{method:"POST"});
    const j=await r.json();
    if(j.error) alert(j.error);
    else setToken(j.link_token);
    setLoading(false);
  }

  const {open,ready} = usePlaidLink({
    token,
    onSuccess: async (public_token, metadata) => {
      const r=await fetch("/api/plaid/exchange",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          public_token,
          institution: metadata.institution,
          accounts: metadata.accounts
        })
      });
      const j=await r.json();
      if(j.error) alert(j.error);
      else onConnected();
    }
  });

  useEffect(()=>{ if(token && ready) open(); },[token,ready,open]);

  return <button className="primary" disabled={loading} onClick={createToken}>
    {loading ? "Opening Plaid…" : "Connect Bank"}
  </button>;
}

export default function Home() {
  const [days,setDays]=useState(30);
  const [annual,setAnnual]=useState(0);
  const [transactions,setTransactions]=useState([]);
  const [connected,setConnected]=useState(false);
  const [institution,setInstitution]=useState("");
  const [loading,setLoading]=useState(true);

  async function load() {
    setLoading(true);
    const [tr,settings]=await Promise.all([
      fetch("/api/transactions").then(r=>r.json()),
      fetch("/api/settings").then(r=>r.json())
    ]);
    setTransactions(tr.transactions || []);
    setConnected(Boolean(tr.connected));
    setInstitution(tr.institutionName || "");
    if(settings.annualTakeHome) setAnnual(settings.annualTakeHome);
    setLoading(false);
  }

  useEffect(()=>{load()},[]);

  const filtered=useMemo(()=>{
    const cutoff=new Date();
    cutoff.setDate(cutoff.getDate()-days+1);
    const iso=cutoff.toISOString().slice(0,10);
    return transactions.filter(t=>t.date>=iso && t.amount>0);
  },[transactions,days]);

  const income=annual*days/365;
  const needs=filtered.filter(t=>t.classification==="need").reduce((s,t)=>s+t.amount,0);
  const wants=filtered.filter(t=>t.classification==="want").reduce((s,t)=>s+t.amount,0);
  const savings=income-needs-wants;
  const pct=n=>income? n/income*100:0;

  const allocation=[
    {name:"Needs",value:Math.max(0,needs)},
    {name:"Wants",value:Math.max(0,wants)},
    {name:"Savings",value:Math.max(0,savings)}
  ];

  const benchmark=[
    {name:"Needs",standard:50,actual:pct(needs)},
    {name:"Wants",standard:30,actual:pct(wants)},
    {name:"Savings",standard:20,actual:pct(savings)}
  ];

  const categories=useMemo(()=>{
    const m={};
    for(const t of filtered) {
      if(t.classification==="ignore") continue;
      const c=(t.category?.[0] || t.personalFinanceCategory?.primary || "Other").replaceAll("_"," ");
      m[c]=(m[c]||0)+t.amount;
    }
    return Object.entries(m).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value).slice(0,10);
  },[filtered]);

  const trend=useMemo(()=>{
    const m={};
    for(const t of filtered) {
      if(t.classification==="ignore") continue;
      m[t.date]=(m[t.date]||0)+t.amount;
    }
    return Object.entries(m).sort(([a],[b])=>a.localeCompare(b)).map(([date,spending])=>({date:date.slice(5),spending}));
  },[filtered]);

  async function classify(id,classification) {
    await fetch("/api/transactions/classify",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({id,classification})
    });
    setTransactions(x=>x.map(t=>t.id===id?{...t,classification}:t));
  }

  return <main>
    <header>
      <div>
        <h1>Finance Command Center</h1>
        <p className="muted">Savings = take-home income not spent on Needs or Wants.</p>
      </div>
      <div className="actions">
        <select value={days} onChange={e=>setDays(Number(e.target.value))}>
          <option value={1}>1 day</option>
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
          <option value={180}>180 days</option>
          <option value={365}>1 year</option>
        </select>
        {connected
          ? <button className="connected">✓ {institution || "Bank connected"}</button>
          : <ConnectButton onConnected={load}/>}
      </div>
    </header>

    <div className="income">
      <label>Annual take-home income</label>
      <input type="number" value={annual} onChange={e=>setAnnual(Number(e.target.value))}/>
      <span>Period allocation: <b>{money(income)}</b> ({days} days)</span>
    </div>

    {!connected && <div className="notice">
      <b>Connect your bank to get live data.</b>
      <span>Click “Connect Bank” and authenticate with your bank through Plaid Link. This app never asks for your bank password directly.</span>
    </div>}

    <section className="grid4">
      <Card title="Period take-home allocation" value={income} sub={`${days} days at ${money(annual)}/year`}/>
      <Card title="Needs" value={needs} sub={`${pct(needs).toFixed(1)}% vs 50% benchmark`}/>
      <Card title="Wants" value={wants} sub={`${pct(wants).toFixed(1)}% vs 30% benchmark`}/>
      <Card title="Implied savings" value={savings} sub={`${pct(savings).toFixed(1)}% vs 20% benchmark`}/>
    </section>

    {savings<0 && <div className="alert">Your spending exceeds your take-home income allocation for this period by {money(Math.abs(savings))}.</div>}

    <section className="charts">
      <div className="panel"><h2>50 / 30 / 20: actual vs standard</h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={benchmark}><XAxis dataKey="name"/><YAxis/><Tooltip/><Legend/>
            <Bar dataKey="standard" name="Standard %"/><Bar dataKey="actual" name="Actual %"/>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="panel"><h2>Allocation</h2>
        <ResponsiveContainer width="100%" height={320}>
          <PieChart><Pie data={allocation} dataKey="value" nameKey="name" outerRadius={105} label>
            {allocation.map((_,i)=><Cell key={i}/>)}
          </Pie><Tooltip formatter={v=>money(v)}/><Legend/></PieChart>
        </ResponsiveContainer>
      </div>
      <div className="panel"><h2>Spending by category</h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={categories} layout="vertical"><XAxis type="number"/><YAxis type="category" dataKey="name" width={110}/><Tooltip formatter={v=>money(v)}/><Bar dataKey="value"/></BarChart>
        </ResponsiveContainer>
      </div>
      <div className="panel"><h2>Spending over time</h2>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={trend}><XAxis dataKey="date"/><YAxis/><Tooltip formatter={v=>money(v)}/><Line type="monotone" dataKey="spending"/></LineChart>
        </ResponsiveContainer>
      </div>
    </section>

    <section className="panel">
      <div className="row"><h2>Transactions</h2><button onClick={load}>↻ Refresh</button></div>
      {loading ? <p>Loading…</p> :
      <div className="tableWrap"><table><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Amount</th><th>Classification</th></tr></thead>
      <tbody>{filtered.map(t=><tr key={t.id}>
        <td>{t.date}</td><td>{t.merchant}</td><td>{(t.category?.[0] || t.personalFinanceCategory?.primary || "Other").replaceAll("_"," ")}</td>
        <td>{money(t.amount)}</td>
        <td><select value={t.classification} onChange={e=>classify(t.id,e.target.value)}>
          <option value="need">Need</option><option value="want">Want</option><option value="ignore">Ignore / transfer</option>
        </select></td>
      </tr>)}</tbody></table></div>}
    </section>
  </main>
}
