
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./AdminDashboard.css";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});
const date = d => d ? new Date(d).toLocaleString("en-NG", {
  day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"
}) : "—";

const nav = [
  ["Overview","/admin","◫"],
  ["Customers","/admin/users","♙"],
  ["Transactions","/admin/transactions","⇄"],
  ["Services & Pricing","/admin/services","▦"],
  ["Settings","/admin/settings","⚙"]
  ["Manual Deposits","/admin/manual-deposits","₦"],
];

export default function AdminDashboard() {
  const [user,setUser] = useState(null);
  const [stats,setStats] = useState({
    users:0,balance:0,transactions:0,bills:0,deposits:0
  });
  const [activity,setActivity] = useState([]);
  const [codes,setCodes] = useState([]);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [form,setForm] = useState({
    code:"",description:"",limit:"",expiry:""
  });

  async function load() {
    setLoading(true);
    setMessage("");

    const {data:{user:current}} = await supabase.auth.getUser();
    setUser(current);

    const [users,wallets,transactions,bills,promos] = await Promise.all([
      supabase.from("profiles").select("id",{count:"exact",head:true}),
      supabase.from("wallets").select("balance"),
      supabase.from("wallet_transactions")
        .select("id,user_id,type,amount,currency,status,description,reference,created_at")
        .order("created_at",{ascending:false}).limit(100),
      supabase.from("bill_orders")
        .select("id,status,amount,service_slug,recipient,reference,created_at")
        .order("created_at",{ascending:false}).limit(30),
      supabase.from("promo_codes").select("*")
        .order("created_at",{ascending:false}).limit(8)
    ]);

    const errors = [users,wallets,transactions,bills,promos]
      .filter(x=>x.error);

    if(errors.length) setMessage(errors[0].error.message);

    const tx = transactions.data || [];
    const successful = tx.filter(x=>x.status==="successful");
    const deposits = successful
      .filter(x=>x.type==="credit")
      .reduce((s,x)=>s+Number(x.amount||0),0);

    setStats({
      users:users.count || 0,
      balance:(wallets.data||[]).reduce((s,x)=>s+Number(x.balance||0),0),
      transactions:tx.length,
      bills:(bills.data||[]).length,
      deposits
    });

    const ids=[...new Set(tx.map(x=>x.user_id).filter(Boolean))];
    let profiles=[];
    if(ids.length) {
      const result=await supabase.from("profiles")
        .select("id,full_name,username,email").in("id",ids);
      profiles=result.data||[];
    }

    const profileMap=Object.fromEntries(
      profiles.map(x=>[x.id,x])
    );

    setActivity(tx.slice(0,8).map(x=>({
      ...x,
      customer:profileMap[x.user_id]?.full_name ||
        profileMap[x.user_id]?.username || "MOSCAT customer"
    })));

    setCodes(promos.data||[]);
    setLoading(false);
  }

  useEffect(()=>{load()},[]);

  async function createPromo(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    const {error}=await supabase.from("promo_codes").insert({
      code:form.code.trim().toUpperCase(),
      description:form.description,
      is_active:true,
      max_redemptions:form.limit?Number(form.limit):null,
      expires_at:form.expiry?new Date(form.expiry).toISOString():null,
      created_by:user.id
    });

    setBusy(false);
    if(error) {
      setMessage(error.message);
      return;
    }

    setForm({code:"",description:"",limit:"",expiry:""});
    setMessage("Promotion created successfully.");
    load();
  }

  async function togglePromo(item) {
    const {error}=await supabase.from("promo_codes")
      .update({is_active:!item.is_active}).eq("id",item.id);

    setMessage(error?.message || "Promotion updated.");
    if(!error) load();
  }

  return (
    <div className="ma-shell">
      <aside className="ma-sidebar">
        <Link to="/admin" className="ma-brand">
          <span className="ma-brand-icon">M</span>
          <span>MOSCAT<small>ADMIN CONSOLE</small></span>
        </Link>

        <div className="ma-nav-label">WORKSPACE</div>
        {nav.map(([label,path,icon])=>(
          <Link key={path} to={path}
            className={"ma-nav-item "+(path==="/admin"?"active":"")}>
            <span>{icon}</span>{label}
          </Link>
        ))}

        <div className="ma-sidebar-bottom">
          <div className="ma-admin-avatar">
            {(user?.email||"A").slice(0,1).toUpperCase()}
          </div>
          <div className="ma-admin-identity">
            <b>Administrator</b>
            <small>{user?.email||"Admin account"}</small>
          </div>
          <button title="Sign out" onClick={async()=>{
            await supabase.auth.signOut();
            window.location.href="/login";
          }}>↗</button>
        </div>
      </aside>

      <main className="ma-main">
        <header className="ma-topbar">
          <div>
            <small>CONTROL CENTRE / OVERVIEW</small>
            <h1>Dashboard</h1>
          </div>
          <div className="ma-top-actions">
            <span className="ma-live"><i/> SYSTEM ONLINE</span>
            <button onClick={load}>↻ Refresh</button>
          </div>
        </header>

        <div className="ma-mobile-nav">
          {nav.map(([label,path])=>(
            <Link key={path} to={path}>{label}</Link>
          ))}
        </div>

        <section className="ma-welcome">
          <div>
            <span>BUSINESS OVERVIEW</span>
            <h2>Welcome back, Admin.</h2>
            <p>Monitor your MOSCAT fintech operations from one place.</p>
          </div>
          <div className="ma-welcome-date">
            {new Date().toLocaleDateString("en-NG",{
              weekday:"long",day:"numeric",month:"long",year:"numeric"
            })}
          </div>
        </section>

        {message && <div className="ma-notice">{message}</div>}

        <section className="ma-stat-grid">
          <article className="ma-stat-card">
            <div className="ma-stat-top"><span>REGISTERED CUSTOMERS</span><i>♙</i></div>
            <strong>{loading?"—":stats.users.toLocaleString()}</strong>
            <small>Customer profiles</small>
          </article>
          <article className="ma-stat-card">
            <div className="ma-stat-top"><span>WALLET LIABILITY</span><i>₦</i></div>
            <strong>{loading?"—":money(stats.balance)}</strong>
            <small>Combined customer wallet balances</small>
          </article>
          <article className="ma-stat-card">
            <div className="ma-stat-top"><span>SUCCESSFUL CREDITS</span><i>↗</i></div>
            <strong>{loading?"—":money(stats.deposits)}</strong>
            <small>Successful credit transactions in latest 100 records</small>
          </article>
          <article className="ma-stat-card">
            <div className="ma-stat-top"><span>RECENT ACTIVITY</span><i>⇄</i></div>
            <strong>{loading?"—":stats.transactions}</strong>
            <small>Latest 100 wallet transactions loaded</small>
          </article>
        </section>

        <section className="ma-content-grid">
          <div className="ma-panel ma-activity-panel">
            <div className="ma-panel-heading">
              <div><span>FINANCIAL ACTIVITY</span><h3>Recent transactions</h3></div>
              <Link to="/admin/transactions">View all →</Link>
            </div>

            {loading?<p className="ma-empty">Loading activity…</p>:
              !activity.length?<p className="ma-empty">No transactions recorded yet.</p>:
              <div className="ma-table-wrap">
                <table className="ma-table">
                  <thead><tr>
                    <th>Customer</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th>
                  </tr></thead>
                  <tbody>
                    {activity.map(x=>(
                      <tr key={x.id}>
                        <td><b>{x.customer}</b><small>{x.reference||"—"}</small></td>
                        <td>{x.type}</td>
                        <td className="ma-amount">{money(x.amount)}</td>
                        <td><span className={"ma-status "+(x.status||"pending")}>{x.status}</span></td>
                        <td>{date(x.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            }
          </div>

          <div className="ma-panel ma-quick-panel">
            <div className="ma-panel-heading">
              <div><span>MANAGEMENT</span><h3>Quick actions</h3></div>
            </div>
            <Link to="/admin/users" className="ma-action"><i>♙</i><span><b>Manage customers</b><small>Review registered accounts</small></span><strong>→</strong></Link>
            <Link to="/admin/transactions" className="ma-action"><i>⇄</i><span><b>Financial records</b><small>Inspect credits and debits</small></span><strong>→</strong></Link>
            <Link to="/admin/services" className="ma-action"><i>▦</i><span><b>Services & pricing</b><small>Manage products and margins</small></span><strong>→</strong></Link>
            <Link to="/admin/settings" className="ma-action"><i>⚙</i><span><b>Platform settings</b><small>Configure operations</small></span><strong>→</strong></Link>
            <div className="ma-mini-metric">
              <span>RECENT BILL ORDERS</span>
              <b>{loading?"—":stats.bills}</b>
              <small>Latest 30 bill orders loaded</small>
            </div>
          </div>
        </section>

        <section className="ma-panel ma-promo-panel">
          <div className="ma-panel-heading">
            <div><span>GROWTH TOOLS</span><h3>Referral & promo campaigns</h3></div>
          </div>
          <form className="ma-promo-form" onSubmit={createPromo}>
            <input required minLength={3} maxLength={32}
              placeholder="PROMO CODE" value={form.code}
              onChange={e=>setForm({...form,code:e.target.value.toUpperCase()})}/>
            <input placeholder="Campaign description" value={form.description}
              onChange={e=>setForm({...form,description:e.target.value})}/>
            <input type="number" min="1" placeholder="Max redemptions"
              value={form.limit} onChange={e=>setForm({...form,limit:e.target.value})}/>
            <input type="datetime-local" value={form.expiry}
              onChange={e=>setForm({...form,expiry:e.target.value})}/>
            <button disabled={busy}>{busy?"Saving…":"＋ Create campaign"}</button>
          </form>

          <div className="ma-promo-list">
            {codes.map(c=>(
              <div className="ma-promo-row" key={c.id}>
                <div><b>{c.code}</b><small>{c.description||"No description"} · {c.redemption_count||0} redemptions</small></div>
                <span className={c.is_active?"ma-status successful":"ma-status failed"}>
                  {c.is_active?"ACTIVE":"INACTIVE"}
                </span>
                <button onClick={()=>togglePromo(c)}>
                  {c.is_active?"Deactivate":"Activate"}
                </button>
              </div>
            ))}
            {!codes.length&&!loading&&<p className="ma-empty">No campaigns created yet.</p>}
          </div>
        </section>

        <footer className="ma-footer">
          MOSCAT FINANCIAL TECHNOLOGY <span>ADMIN CONSOLE · SECURE ACCESS</span>
        </footer>
      </main>
    </div>
  );
}
