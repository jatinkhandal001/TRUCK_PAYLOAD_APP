import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import * as shipmentApi from "../api/shipmentApi";
import Loader from "../components/Loader";
import { formatCapacity, formatCurrency, formatStatusLabel } from "../utils/helpers";

export default function Invoice() {
  const { id } = useParams();
  const [shipment, setShipment] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    shipmentApi.getShipmentById(id).then((r) => setShipment(r.data)).catch((e) => setError(e.response?.data?.detail || "Invoice not found"));
  }, [id]);
  if (error) return <div className="error-banner">{error}</div>;
  if (!shipment) return <Loader />;
  const rate = shipment.weight_kg ? shipment.fee / shipment.weight_kg : 0;
  const created = shipment.created_at ? new Date(/Z|\+/.test(shipment.created_at) ? shipment.created_at : `${shipment.created_at}Z`).toLocaleDateString() : "-";
  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <div className="form-actions" style={{ justifyContent: "space-between" }}>
        <Link to="/shipments" className="btn btn-secondary">Back</Link>
        <button className="btn btn-primary" onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      <h1>Booking invoice</h1>
      <p><strong>Reference:</strong> {shipment.id}<br /><strong>Date:</strong> {created}<br /><strong>Status:</strong> {formatStatusLabel(shipment.status)}</p>
      <p><strong>Billed to:</strong> {shipment.company}</p>
      <table className="trucks-table"><thead><tr><th>Truck</th><th>Route</th><th>Weight</th><th>Rate/kg</th><th>Amount</th></tr></thead>
        <tbody><tr><td>{shipment.truck_number}</td><td>{shipment.origin} → {shipment.destination}</td><td>{formatCapacity(shipment.weight_kg)}</td><td>{formatCurrency(rate)}</td><td>{formatCurrency(shipment.fee)}</td></tr></tbody></table>
      {shipment.cargo_description && <p><strong>Cargo:</strong> {shipment.cargo_description}</p>}
      {shipment.pickup_date && <p><strong>Pickup date:</strong> {shipment.pickup_date}</p>}
      <h2>Total: {formatCurrency(shipment.fee)}</h2>
    </div>
  );
}
