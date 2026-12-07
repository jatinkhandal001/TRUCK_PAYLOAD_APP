import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import * as extrasApi from "../api/extrasApi";
import { formatStatusLabel } from "../utils/helpers";

const when = (value) => value ? new Date(/Z|\+/.test(value) ? value : `${value}Z`).toLocaleString() : "";

export default function PublicTrack() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    extrasApi.getPublicTracking(id).then((r) => setData(r.data)).catch((e) => setError(e.response?.data?.detail || "Tracking reference not found"));
  }, [id]);
  return (
    <div style={{ maxWidth: 560, margin: "2rem auto", padding: "0 1rem" }}>
      <div className="card">
        <h1>Shipment tracking</h1>
        {error && <div className="error-banner">{error}</div>}
        {!data && !error && <p>Loading…</p>}
        {data && <>
          <p><strong>Status:</strong> {formatStatusLabel(data.status)}<br /><strong>Truck:</strong> {data.truck_number}<br /><strong>Route:</strong> {data.origin} → {data.destination}{data.pickup_date && <><br /><strong>Pickup date:</strong> {data.pickup_date}</>}</p>
          {data.last_location && <p><strong>Last known position:</strong> {data.last_location.latitude.toFixed(4)}, {data.last_location.longitude.toFixed(4)} <small>({when(data.last_location.recorded_at)})</small></p>}
          <h2>Timeline</h2>
          <div className="recent-trucks-list">{data.history.map((h, i) => <div key={i} className="recent-truck-row"><span>{formatStatusLabel(h.status)} · {when(h.at)}</span></div>)}</div>
        </>}
      </div>
    </div>
  );
}
