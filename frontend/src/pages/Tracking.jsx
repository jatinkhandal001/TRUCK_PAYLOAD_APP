import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTruckContext } from "../context/TruckContext";
import * as operationsApi from "../api/operationsApi";
import Loader from "../components/Loader";

export default function Tracking() {
  const { trucks, fetchTrucks } = useTruckContext();
  const { user } = useAuth();
  const canRecord = ["admin", "driver"].includes(user?.role);
  const [truckId, setTruckId] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationForm, setLocationForm] = useState({ latitude: "", longitude: "", speed_kph: "", note: "" });
  const [locationMessage, setLocationMessage] = useState(null);

  useEffect(() => { fetchTrucks(); }, [fetchTrucks]);
  useEffect(() => {
    if (!truckId) return undefined;
    const load = () => {
      setLoading(true);
      operationsApi.getLocationHistory(truckId).then((response) => setHistory(response.data)).catch(() => setHistory([])).finally(() => setLoading(false));
    };
    load();
    const interval = window.setInterval(load, 600000);
    return () => window.clearInterval(interval);
  }, [truckId]);

  const points = [...history].reverse();
  const latestUpdate = history[0]?.recorded_at;
  const lastUpdatedLabel = latestUpdate
    ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
        Math.round((new Date(latestUpdate).getTime() - Date.now()) / 60000),
        "minute"
      )
    : null;
  const toPosition = (point) => ({ left: `${Math.min(92, Math.max(8, ((point.longitude + 180) / 360) * 100))}%`, top: `${Math.min(88, Math.max(12, 100 - ((point.latitude + 90) / 180) * 100))}%` });
  const submitLocation = async (event) => {
    event.preventDefault();
    setLocationMessage(null);
    try {
      await operationsApi.addLocation(truckId, { latitude: Number(locationForm.latitude), longitude: Number(locationForm.longitude), speed_kph: Number(locationForm.speed_kph || 0), note: locationForm.note });
      setLocationMessage("GPS update recorded");
      setLocationForm({ latitude: "", longitude: "", speed_kph: "", note: "" });
      const response = await operationsApi.getLocationHistory(truckId);
      setHistory(response.data);
    } catch (err) {
      setLocationMessage(err.response?.data?.detail || "Unable to record GPS update");
    }
  };

  return <div>
    <div className="page-heading"><div><h1>Live truck map</h1><p>Location history refreshes automatically every 10 minutes.</p></div>
      <select className="tracking-select" value={truckId} onChange={(event) => setTruckId(event.target.value)}><option value="">Select a truck</option>{trucks.map((truck) => <option key={truck.id} value={truck.id}>{truck.truck_number} · {truck.origin} to {truck.destination}</option>)}</select>
    </div>
    {!truckId ? <div className="card empty-state">Choose a truck to inspect its latest GPS trail.</div> : loading ? <Loader /> : <div className="tracking-grid">
      <div className="map-panel" aria-label="Truck GPS plot">{points.map((point, index) => <span key={`${point.recorded_at}-${index}`} className={`map-point ${index === points.length - 1 ? "latest" : ""}`} style={toPosition(point)} title={`${point.latitude}, ${point.longitude}`} />)}{points.length === 0 && <span className="map-empty">No GPS updates recorded yet</span>}</div>
      <div className="card">{canRecord && <><h2>Record GPS update</h2><p className="form-hint">Owners can post a current position manually or from a connected tracker.</p>{locationMessage && <div className="success-banner">{locationMessage}</div>}<form onSubmit={submitLocation}><div className="tracking-form-grid"><div className="field"><label>Latitude</label><input required type="number" step="any" min="-90" max="90" value={locationForm.latitude} onChange={(event) => setLocationForm({ ...locationForm, latitude: event.target.value })} /></div><div className="field"><label>Longitude</label><input required type="number" step="any" min="-180" max="180" value={locationForm.longitude} onChange={(event) => setLocationForm({ ...locationForm, longitude: event.target.value })} /></div><div className="field"><label>Speed km/h</label><input type="number" min="0" step="any" value={locationForm.speed_kph} onChange={(event) => setLocationForm({ ...locationForm, speed_kph: event.target.value })} /></div><div className="field"><label>Note</label><input value={locationForm.note} onChange={(event) => setLocationForm({ ...locationForm, note: event.target.value })} placeholder="Optional" /></div></div><button className="btn btn-primary">Record update</button></form></>}<h2 className="tracking-history-title">Recent updates</h2>{history.length === 0 ? <p>No location history yet.</p> : <><p className="tracking-freshness">Last updated {lastUpdatedLabel}.</p><div className="location-list">{history.slice(0, 8).map((point) => <div className="location-row" key={`${point.recorded_at}-${point.latitude}-${point.longitude}`}><strong>{point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}</strong><span>{new Date(point.recorded_at).toLocaleString()}</span></div>)}</div></>}</div>
    </div>}
  </div>;
}
