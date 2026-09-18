import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Boxes, MapPin, Search, Weight } from "lucide-react";
import * as shipmentApi from "../api/shipmentApi";
import { useTruckContext } from "../context/TruckContext";
import Loader from "../components/Loader";
import { formatCapacity, formatCurrency } from "../utils/helpers";

export default function CompanyDashboard() {
  const { trucks, loading: trucksLoading, fetchTrucks } = useTruckContext();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickSearch, setQuickSearch] = useState({ origin: "", destination: "", weight: "" });

  useEffect(() => {
    fetchTrucks();
    shipmentApi.getShipments().then((response) => setShipments(response.data)).finally(() => setLoading(false));
  }, [fetchTrucks]);

  if (trucksLoading || loading) return <Loader />;
  const active = shipments.filter((shipment) => !["cancelled", "rejected", "delivered", "completed"].includes(shipment.status));
  const cargo = shipments.filter((shipment) => shipment.status !== "cancelled" && shipment.status !== "rejected").reduce((total, shipment) => total + shipment.weight_kg, 0);
  const search = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (quickSearch.origin) params.set("origin", quickSearch.origin);
    if (quickSearch.destination) params.set("destination", quickSearch.destination);
    if (quickSearch.weight) params.set("weight_kg", quickSearch.weight);
    navigate(`/book-truck?${params.toString()}`);
  };
  return <div className="company-dashboard dashboard-home">
    <section className="booking-launchpad">
      <div className="launchpad-heading"><div><span className="section-kicker">New shipment</span><h1>Where should we move your cargo?</h1><p>Enter the route and cargo size. We’ll match you with available trucks and transparent rates.</p></div><span className="launchpad-step">1 of 2 · Search</span></div>
      <form className="launchpad-form" onSubmit={search}>
        <label className="route-input"><MapPin size={18}/><span>Pickup city<input aria-label="Pickup city" placeholder="Pickup city" value={quickSearch.origin} onChange={(event) => setQuickSearch({ ...quickSearch, origin: event.target.value })} /></span></label>
        <span className="route-arrow"><ArrowRight size={19}/></span>
        <label className="route-input destination"><MapPin size={18}/><span>Drop city<input aria-label="Drop city" placeholder="Drop city" value={quickSearch.destination} onChange={(event) => setQuickSearch({ ...quickSearch, destination: event.target.value })} /></span></label>
        <label className="weight-input"><span>Cargo weight<input aria-label="Cargo weight in kilograms" type="number" min="1" placeholder="e.g. 1200" value={quickSearch.weight} onChange={(event) => setQuickSearch({ ...quickSearch, weight: event.target.value })} /></span><small>kg</small></label>
        <button className="btn btn-primary"><Search size={17} /> Find trucks</button>
      </form>
      <div className="launchpad-foot"><span><b>Flexible space</b> · book a full truck or only the capacity you need</span><Link to="/shipments">My bookings <ArrowUpRight size={14}/></Link></div>
    </section>
    <section className="company-welcome"><div><span className="section-kicker">Your workspace</span><h2>Shipping made simple.</h2><p>Search, compare and book in a few clear steps—just like booking a ride.</p></div><Link to="/find-truck" className="btn btn-secondary">Browse all capacity <ArrowUpRight size={16}/></Link></section>
    <div className="metric-grid"><div className="metric-card metric-featured"><div className="metric-top"><span>Active bookings</span></div><strong>{active.length}</strong><small>Requests and confirmed loads</small></div><div className="metric-card"><div className="metric-icon mint"><Weight size={18} /></div><span>Total cargo booked</span><strong>{formatCapacity(cargo)}</strong><small>Across your booking history</small></div><div className="metric-card"><div className="metric-icon blue"><Boxes size={18} /></div><span>Available trucks</span><strong>{trucks.filter((truck) => ["active", "on_route"].includes(truck.status) && truck.available_capacity > 0).length}</strong><small>Ready for your next search</small></div><div className="metric-card"><div className="metric-icon amber"><Weight size={18} /></div><span>Booking value</span><strong>{formatCurrency(shipments.reduce((total, shipment) => total + (shipment.status === "cancelled" ? 0 : shipment.fee), 0))}</strong><small>Confirmed and pending value</small></div></div>
    <section className="surface"><div className="surface-heading"><div><span className="section-kicker">Activity</span><h2>Recent bookings</h2></div><Link to="/shipments" className="text-link">All bookings <ArrowUpRight size={15} /></Link></div>{shipments.length === 0 ? <div className="empty-panel"><p>You have no bookings yet.</p><Link to="/find-truck" className="btn btn-primary"><Search size={15} /> Find a truck</Link></div> : <div className="fleet-list">{shipments.slice(0, 5).map((shipment) => <Link className="fleet-row" to="/shipments" key={shipment.id}><span className="fleet-main"><strong>{shipment.truck_number} · {shipment.company}</strong><small>{formatCapacity(shipment.weight_kg)} · {formatCurrency(shipment.fee)} · {shipment.origin} to {shipment.destination}</small></span><span className="person-status">{shipment.status.replace("_", " ")}</span><ArrowUpRight className="row-arrow" size={16} /></Link>)}</div>}</section>
  </div>;
}
