import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Boxes, MapPinned, Navigation, Truck, Weight } from "lucide-react";
import * as truckApi from "../api/truckApi";
import * as shipmentApi from "../api/shipmentApi";
import Loader from "../components/Loader";
import TruckStatus from "../components/TruckStatus";
import { formatCapacity, formatStatusLabel, payloadPercentage } from "../utils/helpers";

export default function DriverDashboard() {
  const [trucks, setTrucks] = useState([]); const [shipments, setShipments] = useState([]); const [loading, setLoading] = useState(true);
  const load = async () => { try { const [t,s] = await Promise.all([truckApi.getTrucks(), shipmentApi.getShipments()]); setTrucks(t.data); setShipments(s.data); } finally { setLoading(false); } };
  useEffect(() => { load(); const id=setInterval(load,60000); return()=>clearInterval(id); }, []);
  if (loading) return <Loader/>;
  const active = shipments.filter(s=>["confirmed","in_transit"].includes(s.status));
  const assigned = trucks[0];
  const delivered = shipments.filter(s=>["delivered","completed"].includes(s.status));
  const deliveredKg = delivered.reduce((n,s)=>n+(s.weight_kg||0),0);
  return <div className="driver-dashboard dashboard-home">
    <section className="command-hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot"/> Driver workspace · Live</div><h1>Everything you need for today's route.</h1><p>Your assigned vehicle, cargo, route activity and GPS controls are available here without jumping through multiple pages.</p><div className="hero-actions"><Link className="btn btn-primary" to="/tracking"><Navigation size={16}/> Update GPS</Link><Link className="btn btn-secondary" to="/shipments"><Boxes size={16}/> View loads</Link></div></div><div className="hero-signal"><Truck size={24}/><strong>{trucks.length}</strong><span>assigned truck{trucks.length===1?"":"s"}</span></div></section>
    <div className="metric-grid"><div className="metric-card"><div className="metric-icon blue"><Truck size={18}/></div><span>Assigned trucks</span><strong>{trucks.length}</strong><small>{assigned ? assigned.truck_number : "No vehicle assigned"}</small></div><div className="metric-card"><div className="metric-icon mint"><Weight size={18}/></div><span>Available capacity</span><strong>{formatCapacity(trucks.reduce((n,t)=>n+(t.available_capacity||0),0))}</strong><small>Ready capacity across assignments</small></div><div className="metric-card"><div className="metric-icon amber"><Boxes size={18}/></div><span>Active loads</span><strong>{active.length}</strong><small>Confirmed and in transit</small></div><div className="metric-card"><div className="metric-icon mint"><Weight size={18}/></div><span>Delivered</span><strong>{delivered.length}</strong><small>{formatCapacity(deliveredKg)} moved in total</small></div></div>
    {assigned ? <section className="surface driver-truck-card"><div className="surface-heading"><div><span className="section-kicker">Assigned vehicle</span><h2>{assigned.truck_number}</h2></div><TruckStatus status={assigned.status}/></div><div className="driver-truck-grid"><div><span>Route</span><strong>{assigned.origin} → {assigned.destination}</strong></div><div><span>Capacity</span><strong>{formatCapacity(assigned.capacity)}</strong></div><div><span>Loaded</span><strong>{formatCapacity(assigned.current_payload)}</strong></div><div><span>Utilization</span><strong>{payloadPercentage(assigned.current_payload, assigned.capacity)}%</strong></div></div><div className="meter large"><span style={{width:`${payloadPercentage(assigned.current_payload,assigned.capacity)}%`}}/></div><div className="driver-actions"><Link className="btn btn-primary" to="/tracking"><MapPinned size={16}/> Open GPS</Link><Link className="btn btn-secondary" to={`/trucks/${assigned.id}`} >Vehicle details <ArrowUpRight size={15}/></Link></div></section> : <div className="empty-panel"><Truck size={24}/><p>No truck is assigned to your driver account yet. Ask an administrator to assign one.</p></div>}
    <section className="surface"><div className="surface-heading"><div><span className="section-kicker">Route workload</span><h2>Current loads</h2></div></div>{active.length===0?<div className="empty-panel"><p>No active loads on your assigned vehicle.</p></div>:<div className="fleet-list">{active.map(s=><Link className="fleet-row" to="/shipments" key={s.id}><span className="fleet-main"><strong>{formatCapacity(s.weight_kg)} · {s.company}</strong><small>{s.origin} → {s.destination}</small></span><span className="person-status">{formatStatusLabel(s.status)}</span><ArrowUpRight className="row-arrow" size={16}/></Link>)}</div>}</section>
  </div>;
}
