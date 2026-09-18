import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import * as shipmentApi from "../api/shipmentApi";
import * as operationsApi from "../api/operationsApi";
import Loader from "../components/Loader";
import { formatCapacity, formatCurrency } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";

export default function Shipments() {
  const [shipments, setShipments] = useState([]);
  const [companyFilter, setCompanyFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const canManageStatus = ["admin", "driver"].includes(user?.role);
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
      else await shipmentApi.rejectBooking(id);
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
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setSearchParams(event.target.value ? { status: event.target.value } : {}); }}><option value="">All booking statuses</option><option value="pending">Pending requests</option><option value="confirmed">Confirmed</option><option value="in_transit">In transit</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select>
      </form>

      {error && <div className="error-banner">{error}</div>}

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
                <th>Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => (
                <tr key={s.id}>
                  <td data-label="Company">{s.company}</td>
                  <td data-label="Truck">{s.truck_number}</td>
                  <td data-label="Route">{s.origin} → {s.destination}</td>
                  <td data-label="Weight">{formatCapacity(s.weight_kg)}</td>
                  <td data-label="Fee">{formatCurrency(s.fee)}</td>
                  <td data-label="Status">{canManageStatus ? <select className="status-select" value={s.status} disabled={s.status === "cancelled" || s.status === "delivered" || s.status === "rejected"} onChange={(event) => handleStatusChange(s.id, event.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="in_transit">In transit</option><option value="delivered">Delivered</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="rejected">Rejected</option></select> : <span className={`status-badge status-${s.status}`}>{s.status.replace("_", " ")}</span>}</td>
                  <td data-label="Actions">
                    {s.status === "pending" && user?.role === "admin" ? <div className="row-actions"><button className="btn btn-primary" onClick={() => decideBooking(s.id, true)}>Accept</button><button className="btn btn-secondary" onClick={() => decideBooking(s.id, false)}>Reject</button></div> : s.status === "confirmed" && canCancel && (
                      <button className="btn btn-secondary" onClick={() => handleCancel(s.id)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
