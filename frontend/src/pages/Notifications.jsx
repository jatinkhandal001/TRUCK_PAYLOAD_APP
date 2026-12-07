import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import * as operationsApi from "../api/operationsApi";
import * as extrasApi from "../api/extrasApi";
import Loader from "../components/Loader";

const when = (value) => value ? new Date(/Z|\+/.test(value) ? value : `${value}Z`).toLocaleString() : "";

export default function Notifications() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const load = () => operationsApi.getNotifications().then((r) => setItems(r.data)).catch(() => setError("Unable to load notifications"));
  useEffect(() => { load(); }, []);
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch { setError("Action failed"); } };
  if (!items && !error) return <Loader />;
  return (
    <div>
      <div className="page-heading"><div><h1>Notifications</h1><p>Booking updates and alerts for your account.</p></div>
        <div className="row-actions">
          <button className="btn btn-secondary" disabled={!items?.some((n) => !n.read)} onClick={() => act(operationsApi.markAllNotificationsRead)}>Mark all read</button>
          <button className="btn btn-secondary" disabled={!items?.length} onClick={() => window.confirm("Delete all notifications?") && act(extrasApi.clearNotifications)}>Clear all</button>
        </div></div>
      {error && <div className="error-banner">{error}</div>}
      {items?.length === 0 ? <div className="card empty-state">You're all caught up.</div> : <div className="card recent-trucks-list">{items?.map((n) => (
        <div key={n.id} className="recent-truck-row" style={{ opacity: n.read ? 0.65 : 1 }}>
          <span><strong>{n.title}</strong><br /><small>{n.message} · {when(n.created_at)}</small></span>
          <span className="row-actions">{!n.read && <button className="btn btn-secondary" onClick={() => act(() => operationsApi.markNotificationRead(n.id))}>Mark read</button>}<button className="btn btn-secondary" title="Delete" onClick={() => act(() => extrasApi.deleteNotification(n.id))}><Trash2 size={13} /></button></span>
        </div>))}</div>}
    </div>
  );
}
