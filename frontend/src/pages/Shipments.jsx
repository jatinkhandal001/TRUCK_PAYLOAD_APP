import { Fragment, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as extrasApi from "../api/extrasApi";
import * as shipmentApi from "../api/shipmentApi";
import * as operationsApi from "../api/operationsApi";
import Loader from "../components/Loader";
import { formatCapacity, formatCurrency } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";

export default function Shipments() {
  const [shipments, setShipments] = useState([]);
  const [companyFilter, setCompanyFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [openTimeline, setOpenTimeline] = useState(null);
  const [reviewed, setReviewed] = useState([]);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const canManageStatus = ["admin", "driver"].includes(user?.role);
  const nextStatuses = (s) => canManageStatus ? (user.role === "driver" ? { confirmed: ["in_transit"], in_transit: ["delivered"] } : { pending: ["confirmed", "rejected", "cancelled"], confirmed: ["in_transit", "cancelled"], in_transit: ["delivered"] })[s] || [] : [];
  const canCancel = ["admin", "company_member"].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");

  const load = async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await shipmentApi.getShipments(params);
      setShipments(statusFilter ? response.data.filter((shipment) => shipment.status === statusFilter) : response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load shipments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  useEffect(() => {
    if (user?.role === "company_member") extrasApi.getMyReviewed().then((r) => setReviewed(r.data)).catch(() => {});
  }, [user?.role]);

  const reviewBooking = async (id) => {
    const rating = Number(window.prompt("Rate this delivery from 1 (poor) to 5 (excellent)"));
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;
    const comment = window.prompt("Add a comment (optional)") || null;
    try {
      await extrasApi.addReview(id, { rating, comment });
      setReviewed((prev) => [...prev, id]);
      setNotice("Thanks for your review!");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to submit review");
    }
  };

  const copyTrackingLink = async (id) => {
    const link = `${window.location.origin}/track/${id}`;
    try { await navigator.clipboard.writeText(link); setNotice("Tracking link copied"); } catch { setNotice(link); }
  };

  const acceptAllPending = async () => {
    const pending = shipments.filter((s) => s.status === "pending");
    if (!pending.length || !window.confirm(`Accept ${pending.length} pending request(s)?`)) return;
    const results = await Promise.allSettled(pending.map((s) => shipmentApi.acceptBooking(s.id)));
    const failed = results.filter((r) => r.status === "rejected").length;
    setNotice(`Accepted ${pending.length - failed} request(s)${failed ? `, ${failed} failed` : ""}`);
    load();
  };

  const exportCsv = () => {
    const header = ["Company", "Truck", "Origin", "Destination", "Weight (kg)", "Cargo", "Pickup date", "Fee", "Status"];
    const cell = (v) => `"${String(v ?? "").replace(/"/g, "\"\"")}"`;
    const rows = shipments.map((s) => [s.company, s.truck_number, s.origin, s.destination, s.weight_kg, s.cargo_description, s.pickup_date, s.fee, s.status].map(cell).join(","));
    const url = URL.createObjectURL(new Blob([[header.map(cell).join(","), ...rows].join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url; link.download = "bookings.csv"; link.click();
    URL.revokeObjectURL(url);
  };

  const handleFilter = (e) => {
    e.preventDefault();
    load(companyFilter ? { company: companyFilter } : {});
  };

  const handleCancel = async (id) => {
    try {
      await shipmentApi.cancelShipment(id);
      load(companyFilter ? { company: companyFilter } : {});
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to cancel shipment");
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await operationsApi.updateShipmentStatus(id, status);
      load(companyFilter ? { company: companyFilter } : {});
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to update shipment status");
    }
  };

  const decideBooking = async (id, accepted) => {
    try {
      if (accepted) await shipmentApi.acceptBooking(id);
      else {
        const reason = window.prompt("Reason for rejecting (shown to the customer, optional)");
        if (reason === null) return;
        await shipmentApi.rejectBooking(id, reason);
      }
      load(companyFilter ? { company: companyFilter } : {});
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to decide booking request");
    }
  };

  return (
    <div>
      <form className="trucks-toolbar" onSubmit={handleFilter}>
        <input
          className="search-bar"
          placeholder="Filter by company name"
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
        />
        <button type="submit" className="btn btn-secondary">
          Filter
        </button>
        <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={shipments.length === 0}>Export CSV</button>
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setSearchParams(event.target.value ? { status: event.target.value } : {}); }}><option value="">All booking statuses</option><option value="pending">Pending requests</option><option value="confirmed">Confirmed</option><option value="in_transit">In transit</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select>
      </form>

      {error && <div className="error-banner">{error}</div>}
      {notice && <div className="success-banner">{notice}</div>}
      {user?.role === "admin" && shipments.some((s) => s.status === "pending") && <div className="form-actions"><button className="btn btn-primary" onClick={acceptAllPending}>Accept all pending</button></div>}

      {loading ? (
        <Loader />
      ) : shipments.length === 0 ? (
        <p>No shipments booked yet.</p>
      ) : (
        <div className="trucks-table-wrapper">
          <table className="trucks-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Truck</th>
                <th>Route</th>
                <th>Weight</th>
                <th>Cargo</th>
                <th>Pickup</th>
                <th>Booked on</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => (
                <Fragment key={s.id}><tr>
                  <td data-label="Company">{s.company}</td>
                  <td data-label="Truck">{s.truck_number}</td>
                  <td data-label="Route">{s.origin} → {s.destination}</td>
                  <td data-label="Weight">{formatCapacity(s.weight_kg)}</td>
                  <td data-label="Cargo">{s.cargo_description || "-"}</td>
                  <td data-label="Pickup">{s.pickup_date || "-"}</td>
                  <td data-label="Booked on">{s.created_at ? new Date(s.created_at.endsWith("Z") || s.created_at.includes("+") ? s.created_at : s.created_at + "Z").toLocaleDateString() : "-"}</td>
                  <td data-label="Fee">{formatCurrency(s.fee)}</td>
                  <td data-label="Status">{canManageStatus ? <select className="status-select" value={s.status} disabled={nextStatuses(s.status).length === 0} onChange={(event) => handleStatusChange(s.id, event.target.value)}>{[s.status, ...nextStatuses(s.status)].map((value) => <option key={value} value={value}>{value.replace("_", " ").replace(/^./, (c) => c.toUpperCase())}</option>)}</select> : <span className={`status-badge status-${s.status}`}>{s.status.replace("_", " ")}</span>}</td>
                  <td data-label="Actions">
                    {s.status === "pending" && user?.role === "admin" ? <div className="row-actions"><button className="btn btn-primary" onClick={() => decideBooking(s.id, true)}>Accept</button><button className="btn btn-secondary" onClick={() => decideBooking(s.id, false)}>Reject</button></div> : ["pending", "confirmed"].includes(s.status) && canCancel && (
                      <button className="btn btn-secondary" onClick={() => handleCancel(s.id)}>
                        Cancel
                      </button>
                    )}
                    <div className="row-actions">
                      <button className="btn btn-secondary" onClick={() => setOpenTimeline(openTimeline === s.id ? null : s.id)}>{openTimeline === s.id ? "Hide timeline" : "Timeline"}</button>
                      <Link className="btn btn-secondary" to={`/invoice/${s.id}`}>Invoice</Link>
                      <button className="btn btn-secondary" onClick={() => copyTrackingLink(s.id)}>Copy tracking link</button>
                      {user?.role === "company_member" && ["delivered", "completed"].includes(s.status) && !reviewed.includes(s.id) && <button className="btn btn-primary" onClick={() => reviewBooking(s.id)}>Rate delivery</button>}
                    </div>
                  </td>
                </tr>
                {openTimeline === s.id && <tr><td colSpan="10"><strong>Timeline:</strong> {(s.history || []).map((h) => `${h.status.replace("_", " ")} (${h.at ? new Date(/Z|\+/.test(h.at) ? h.at : `${h.at}Z`).toLocaleString() : ""})`).join(" → ") || "No history"}{s.reason && <><br /><strong>Reason:</strong> {s.reason}</>}</td></tr>}</Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
