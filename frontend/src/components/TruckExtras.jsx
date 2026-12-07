import { useCallback, useEffect, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import * as extrasApi from "../api/extrasApi";
import { formatCurrency } from "../utils/helpers";

const today = () => new Date().toISOString().slice(0, 10);
const errorText = (err, fallback) => { const d = err.response?.data?.detail; return typeof d === "string" ? d : fallback; };

export default function TruckExtras({ truckId, isAdmin }) {
  const [maintenance, setMaintenance] = useState([]);
  const [report, setReport] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState(null);
  const [mForm, setMForm] = useState({ description: "", cost: "", service_date: today(), next_service_date: "" });
  const [eForm, setEForm] = useState({ category: "fuel", amount: "", note: "", expense_date: today() });

  const load = useCallback(async () => {
    try {
      const reviewRes = await extrasApi.getTruckReviews(truckId);
      setReviews(reviewRes.data);
      if (isAdmin) {
        const [m, r] = await Promise.all([extrasApi.getMaintenance(truckId), extrasApi.getExpenseReport(truckId)]);
        setMaintenance(m.data);
        setReport(r.data);
      }
    } catch (err) {
      setError(errorText(err, "Unable to load truck records"));
    }
  }, [truckId, isAdmin]);

  useEffect(() => { load(); }, [load]);

  const run = async (action, reset) => {
    setError(null);
    try { await action(); reset?.(); await load(); } catch (err) { setError(errorText(err, "Action failed")); }
  };

  const submitMaintenance = (event) => {
    event.preventDefault();
    run(() => extrasApi.addMaintenance(truckId, { description: mForm.description, cost: Number(mForm.cost || 0), service_date: mForm.service_date, next_service_date: mForm.next_service_date || null }),
      () => setMForm({ description: "", cost: "", service_date: today(), next_service_date: "" }));
  };
  const submitExpense = (event) => {
    event.preventDefault();
    run(() => extrasApi.addExpense(truckId, { category: eForm.category, amount: Number(eForm.amount), note: eForm.note || null, expense_date: eForm.expense_date }),
      () => setEForm({ category: "fuel", amount: "", note: "", expense_date: today() }));
  };

  return (
    <div style={{ flex: "1 1 100%", display: "flex", gap: "1.5em", flexWrap: "wrap" }}>
      {error && <div className="error-banner" style={{ flex: "1 1 100%" }}>{error}</div>}

      <div className="card" style={{ flex: "1 1 320px" }}>
        <h2>Customer reviews</h2>
        {!reviews || reviews.count === 0 ? <p>No reviews yet.</p> : <>
          <p><Star size={15} fill="currentColor" /> <strong>{reviews.average}</strong> / 5 · {reviews.count} review{reviews.count === 1 ? "" : "s"}</p>
          <div className="recent-trucks-list">{reviews.reviews.slice(0, 5).map((r) => <div key={r.id} className="recent-truck-row"><span>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {r.author}{r.comment ? ` — ${r.comment}` : ""}</span></div>)}</div>
        </>}
      </div>

      {isAdmin && <>
        <div className="card" style={{ flex: "1 1 320px" }}>
          <h2>Profit &amp; expenses</h2>
          {report && <p>Revenue <strong>{formatCurrency(report.revenue)}</strong> · Expenses <strong>{formatCurrency(report.total_expenses)}</strong> · Profit <strong style={{ color: report.profit < 0 ? "#b91c1c" : "#1a7f4e" }}>{formatCurrency(report.profit)}</strong></p>}
          <form onSubmit={submitExpense} className="tracking-form-grid">
            <div className="field"><label>Category</label><select value={eForm.category} onChange={(e) => setEForm({ ...eForm, category: e.target.value })}>{["fuel", "toll", "driver", "repair", "other"].map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
            <div className="field"><label>Amount (₹)</label><input required type="number" min="0.01" step="0.01" value={eForm.amount} onChange={(e) => setEForm({ ...eForm, amount: e.target.value })} /></div>
            <div className="field"><label>Date</label><input required type="date" value={eForm.expense_date} onChange={(e) => setEForm({ ...eForm, expense_date: e.target.value })} /></div>
            <div className="field"><label>Note</label><input value={eForm.note} maxLength="200" onChange={(e) => setEForm({ ...eForm, note: e.target.value })} /></div>
            <button className="btn btn-primary">Add expense</button>
          </form>
          <div className="recent-trucks-list">{report?.expenses.slice(0, 8).map((x) => <div key={x.id} className="recent-truck-row"><span>{x.expense_date} · {x.category} · {formatCurrency(x.amount)}{x.note ? ` · ${x.note}` : ""}</span><button className="btn btn-secondary" title="Delete" onClick={() => run(() => extrasApi.deleteExpense(x.id))}><Trash2 size={13} /></button></div>)}</div>
        </div>

        <div className="card" style={{ flex: "1 1 320px" }}>
          <h2>Maintenance log</h2>
          <form onSubmit={submitMaintenance} className="tracking-form-grid">
            <div className="field"><label>Work done</label><input required minLength="2" maxLength="300" value={mForm.description} onChange={(e) => setMForm({ ...mForm, description: e.target.value })} /></div>
            <div className="field"><label>Cost (₹)</label><input type="number" min="0" step="0.01" value={mForm.cost} onChange={(e) => setMForm({ ...mForm, cost: e.target.value })} /></div>
            <div className="field"><label>Service date</label><input required type="date" value={mForm.service_date} onChange={(e) => setMForm({ ...mForm, service_date: e.target.value })} /></div>
            <div className="field"><label>Next service</label><input type="date" value={mForm.next_service_date} onChange={(e) => setMForm({ ...mForm, next_service_date: e.target.value })} /></div>
            <button className="btn btn-primary">Add record</button>
          </form>
          {maintenance.length === 0 ? <p>No maintenance recorded.</p> : <div className="recent-trucks-list">{maintenance.slice(0, 8).map((m) => <div key={m.id} className="recent-truck-row"><span>{m.service_date} · {m.description} · {formatCurrency(m.cost)}{m.next_service_date ? ` · next ${m.next_service_date}` : ""}</span><button className="btn btn-secondary" title="Delete" onClick={() => run(() => extrasApi.deleteMaintenance(m.id))}><Trash2 size={13} /></button></div>)}</div>}
        </div>
      </>}
    </div>
  );
}
