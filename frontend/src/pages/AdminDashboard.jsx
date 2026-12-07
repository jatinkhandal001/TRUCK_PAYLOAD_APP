import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, AlertTriangle, ArrowUpRight, Boxes, CircleDollarSign, MapPinned, Plus, ShieldCheck, Truck, Users, Zap } from "lucide-react";
import * as operationsApi from "../api/operationsApi";
import * as shipmentApi from "../api/shipmentApi";
import * as adminApi from "../api/adminApi";
import Loader from "../components/Loader";
import { formatCapacity, formatCurrency, formatStatusLabel, payloadPercentage } from "../utils/helpers";

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const load = async (initial = false) => {
    if (initial) setLoading(true); else setRefreshing(true);
    try {
      const [a, s, u] = await Promise.all([operationsApi.getAnalytics(), shipmentApi.getShipments(), adminApi.getUsers()]);
      setAnalytics(a.data); setShipments(s.data); setUsers(u.data);
    } finally { setLoading(false); setRefreshing(false); }
  };
  useEffect(() => { load(true); const id = setInterval(() => load(false), 60000); return () => clearInterval(id); }, []);
  const pending = useMemo(() => shipments.filter(s => s.status === "pending"), [shipments]);
  const activeUsers = users.filter(u => u.is_active).length;
  if (loading) return <Loader />;
  
  return <div className="admin-dashboard dashboard-home">
    <section className="command-hero admin-hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="live-dot" /> Admin command center · Live</div>
        <h1>Run the entire fleet from one screen.</h1>
        <p>Monitor fleet health, approve bookings, manage users, inspect GPS activity and keep every logistics workflow moving.</p>
        <div className="hero-actions">
          <Link className="btn btn-primary" to="/trucks/add"><Plus size={16}/> Add truck</Link>
          <Link className="btn btn-secondary" to="/people"><Users size={16}/> Manage users</Link>
          <Link className="btn btn-secondary" to="/tracking"><MapPinned size={16}/> Live tracking</Link>
        </div>
      </div>
      <div className="hero-signal"><Activity size={24}/><strong>{analytics?.on_route_trucks || 0}</strong><span>trucks on route</span></div>
    </section>

    <div className="quick-actions">
      <span>Admin shortcuts</span>
      <Link className="quick-action" to="/trucks"><Truck size={16}/> Fleet</Link>
      <Link className="quick-action" to="/shipments"><Boxes size={16}/> Bookings <b>{pending.length}</b></Link>
      <Link className="quick-action" to="/people"><Users size={16}/> Users <b>{activeUsers}</b></Link>
      <Link className="quick-action" to="/tracking"><MapPinned size={16}/> GPS</Link>
    </div>

    <div className="metric-grid">
      <Metric icon={<Truck size={18}/>} label="Total fleet" value={analytics?.total_trucks || 0} note={`${analytics?.available_trucks || 0} available · ${analytics?.on_route_trucks || 0} on route`} />
      <Metric icon={<Zap size={18}/>} label="Available capacity" value={formatCapacity(analytics?.available_capacity_kg || 0)} note={`${formatCapacity(analytics?.reserved_capacity_kg || 0)} reserved`} />
      <Metric icon={<Boxes size={18}/>} label="Active shipments" value={analytics?.active_shipments || 0} note={`${pending.length} waiting for approval`} />
      <Metric icon={<CircleDollarSign size={18}/>} label="Today's booking value" value={formatCurrency(analytics?.today_revenue || 0)} note={`${formatCurrency(analytics?.revenue || 0)} total booked`} />
    </div>

    <section className="surface attention-surface">
      <div className="surface-heading"><div><span className="section-kicker">Act now</span><h2>Attention required</h2></div><span className="attention-summary">{analytics?.attention?.length || 0} open item{analytics?.attention?.length === 1 ? "" : "s"}</span></div>
      {!analytics?.attention?.length ? <div className="empty-panel"><ShieldCheck size={24}/><p>No operational alerts right now.</p></div> : <div className="attention-list">{analytics.attention.map((item) => <Link to={item.action_path} className="attention-row" key={item.kind}><span className={`attention-icon ${item.kind}`}><AlertTriangle size={17}/></span><span><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowUpRight size={17}/></Link>)}</div>}
    </section>

    <div className="admin-grid">
      <section className="surface">
        <div className="surface-heading"><div><span className="section-kicker">Needs attention</span><h2>Booking queue</h2></div><Link className="text-link" to="/shipments">Open bookings <ArrowUpRight size={15}/></Link></div>
        {pending.length === 0 ? <div className="empty-panel"><ShieldCheck size={24}/><p>No pending booking requests. Your queue is clear.</p></div> : <div className="admin-list">{pending.slice(0,6).map(s => <div className="admin-list-row" key={s.id}><div><strong>{s.truck_number}</strong><small>{s.company} · {formatCapacity(s.weight_kg)} · {formatCurrency(s.fee)}</small></div><span className="person-status pending">Pending</span><Link className="icon-link" to="/shipments"><ArrowUpRight size={15}/></Link></div>)}</div>}
      </section>
      <section className="surface">
        <div className="surface-heading"><div><span className="section-kicker">Utilization</span><h2>Fleet health</h2></div><Link className="icon-link" to="/trucks"><ArrowUpRight size={16}/></Link></div>
        <div className="admin-capacity"><div><span>Reserved capacity</span><strong>{formatCapacity(analytics?.reserved_capacity_kg || 0)}</strong></div><div className="meter large"><span style={{width: `${Math.min(100, Math.round(((analytics?.reserved_capacity_kg || 0) / Math.max(1, (analytics?.reserved_capacity_kg || 0) + (analytics?.available_capacity_kg || 0))) * 100))}%`}} /></div><small>{Math.round(((analytics?.reserved_capacity_kg || 0) / Math.max(1, (analytics?.reserved_capacity_kg || 0) + (analytics?.available_capacity_kg || 0))) * 100)}% of total fleet capacity allocated</small></div>
        <div className="admin-mini-grid"><div><span>Active drivers</span><strong>{analytics?.active_drivers || 0}</strong></div><div><span>GPS stale</span><strong>{analytics?.stale_gps_trucks || 0}</strong></div><div><span>Maintenance</span><strong>{analytics?.maintenance_trucks || 0}</strong></div><div><span>Refresh</span><strong>{refreshing ? "…" : "60s"}</strong></div></div>
      </section>
    </div>

    <section className="surface"><div className="surface-heading"><div><span className="section-kicker">Last 7 days</span><h2>Booking value trend</h2></div></div><div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120 }}>{(analytics?.revenue_trend || []).map((d) => { const max = Math.max(1, ...analytics.revenue_trend.map((x) => x.revenue)); return <div key={d.date} title={`${d.date}: ${formatCurrency(d.revenue)}`} style={{ flex: 1, textAlign: "center", fontSize: 11 }}><div style={{ height: `${Math.max(2, (d.revenue / max) * 90)}px`, background: "#1d5fd6", borderRadius: 4 }} />{d.date.slice(5)}</div>; })}</div></section>

    <section className="surface"><div className="surface-heading"><div><span className="section-kicker">Performance</span><h2>Top trucks by revenue</h2></div></div>{!analytics?.top_trucks?.length ? <div className="empty-panel"><p>No revenue recorded yet.</p></div> : <div className="admin-list">{analytics.top_trucks.map((t) => <div className="admin-list-row" key={t.truck_id}><div><strong>{t.truck_number}</strong></div><strong>{formatCurrency(t.revenue)}</strong><Link className="icon-link" to={`/trucks/${t.truck_id}`}><ArrowUpRight size={15}/></Link></div>)}</div>}</section>

    <section className="surface"><div className="surface-heading"><div><span className="section-kicker">Operations</span><h2>Recent booking activity</h2></div><Link className="text-link" to="/shipments">View all <ArrowUpRight size={15}/></Link></div>{shipments.length === 0 ? <div className="empty-panel"><p>No booking activity yet.</p></div> : <div className="fleet-list">{shipments.slice(0,8).map(s => <Link className="fleet-row" to="/shipments" key={s.id}><span className="fleet-main"><strong>{s.truck_number} · {s.company}</strong><small>{formatCapacity(s.weight_kg)} · {formatCurrency(s.fee)} · {s.origin} → {s.destination}</small></span><span className={`person-status ${s.status}`}>{formatStatusLabel(s.status)}</span><ArrowUpRight className="row-arrow" size={16}/></Link>)}</div>}</section>
  </div>;
}
function Metric({ icon, label, value, note }) { return <div className="metric-card"><div className="metric-icon blue">{icon}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>; }
