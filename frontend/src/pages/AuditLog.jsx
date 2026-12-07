import { useEffect, useState } from "react";
import * as extrasApi from "../api/extrasApi";
import Loader from "../components/Loader";

const when = (value) => value ? new Date(/Z|\+/.test(value) ? value : `${value}Z`).toLocaleString() : "";

export default function AuditLog() {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { extrasApi.getAuditLogs(200).then((r) => setLogs(r.data)).catch(() => setError("Unable to load audit log")); }, []);
  if (error) return <div className="error-banner">{error}</div>;
  if (!logs) return <Loader />;
  return (
    <div>
      <div className="page-heading"><div><span className="section-kicker">Security</span><h1>Audit log</h1><p>Who changed what — trucks, bookings and user roles.</p></div></div>
      {logs.length === 0 ? <div className="card empty-state">No activity recorded yet.</div> : <div className="trucks-table-wrapper"><table className="trucks-table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>
        {logs.map((l) => <tr key={l.id}><td data-label="When">{when(l.created_at)}</td><td data-label="Who">{l.actor_name}</td><td data-label="Action">{l.action}</td><td data-label="Target">{l.target_type} {String(l.target_id).slice(-6)}</td><td data-label="Details">{JSON.stringify(l.after || {})}</td></tr>)}
      </tbody></table></div>}
    </div>
  );
}
