import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";
import * as truckApi from "../api/truckApi";
import * as shipmentApi from "../api/shipmentApi";
import { useTruckContext } from "../context/TruckContext";
import Loader from "../components/Loader";
import TruckStatus from "../components/TruckStatus";
import TruckExtras from "../components/TruckExtras";
import ConfirmDelete from "../components/ConfirmDelete";
import { formatCapacity, formatCurrency, payloadPercentage } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";

export default function TruckDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { removeTruck } = useTruckContext();
  const { user } = useAuth();
  const canManage = user?.role === "admin";

  const [truck, setTruck] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const loadTruck = () => {
    return truckApi.getTruckById(id).then((res) => setTruck(res.data));
  };

  const loadShipments = () => {
    return shipmentApi
      .getShipments({ truck_id: id })
      .then((res) => setShipments(res.data.filter((s) => s.status === "confirmed")));
  };

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    Promise.all([loadTruck(), loadShipments()])
      .catch((err) => {
        if (!ignore) setError(err.response?.data?.detail || "Truck not found");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleDelete = async () => {
    const result = await removeTruck(id);
    if (result.success) {
      navigate("/trucks");
    }
  };

  const handleCancelShipment = async (shipmentId) => {
    try {
      setError(null);
      await shipmentApi.cancelShipment(shipmentId);
      await Promise.all([loadTruck(), loadShipments()]);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to cancel this booking");
    }
  };

  if (loading) return <Loader />;
  if (error) return <div className="error-banner">{error}</div>;
  if (!truck) return null;

  const pct = payloadPercentage(truck.current_payload, truck.capacity);

  return (
    <div style={{ display: "flex", gap: "1.5em", flexWrap: "wrap" }}>
      <div className="card" style={{ maxWidth: 480, flex: "1 1 380px" }}>
        <div className="truck-card-header" style={{ marginBottom: "1em" }}>
          <div>
            <h1 style={{ marginBottom: 4 }}>{truck.truck_number}</h1>
            <div className="truck-card-meta">
              {truck.truck_type} · {truck.company}
            </div>
          </div>
          <TruckStatus status={truck.status} />
        </div>

        <p>
          <strong>Route:</strong> {truck.origin} → {truck.destination}
          <br />
          <strong>Driver ID:</strong> {truck.driver_id}
          <br />
          <strong>Rate:</strong> {formatCurrency(truck.rate_per_kg)} per kg
          {truck.departure_date && <><br /><strong>Departure:</strong> {truck.departure_date}</>}
          {canManage && truck.insurance_expiry && <><br /><strong>Insurance expiry:</strong> {truck.insurance_expiry}</>}
          {canManage && truck.permit_expiry && <><br /><strong>Permit expiry:</strong> {truck.permit_expiry}</>}
        </p>

        <div style={{ marginBottom: "1.25em" }}>
          <div className="truck-card-meta" style={{ marginBottom: 4 }}>
            Booked: {formatCapacity(truck.current_payload)} / {formatCapacity(truck.capacity)} ({pct}%)
            &nbsp;·&nbsp; Available: {formatCapacity(truck.available_capacity)}
          </div>
          <div className="payload-bar-track" style={{ width: "100%" }}>
            <div className="payload-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {canManage && <div className="form-actions">
          <Link to={`/trucks/${id}/edit`} className="btn btn-secondary">
            <Pencil size={16} />
            Edit
          </Link>
          <button className="btn btn-danger" onClick={() => setConfirmingDelete(true)}>
            <Trash2 size={16} />
            Delete
          </button>
        </div>}
      </div>

      <div className="card" style={{ flex: "1 1 320px" }}>
        <h2>Partner Bookings</h2>
        {shipments.length === 0 ? (
          <p>No companies have booked space on this truck yet.</p>
        ) : (
          <div className="recent-trucks-list">
            {shipments.map((s) => (
              <div key={s.id} className="recent-truck-row">
                <span>
                  {s.company} · {formatCapacity(s.weight_kg)} · {formatCurrency(s.fee)}
                </span>
                {canManage && <button
                  className="btn btn-secondary"
                  style={{ padding: "0.3em 0.7em", fontSize: "0.78rem" }}
                  onClick={() => handleCancelShipment(s.id)}
                >
                  Cancel
                </button>}
              </div>
            ))}
          </div>
        )}
      </div>

      {user?.role !== "driver" && <TruckExtras truckId={id} isAdmin={canManage} />}

      {confirmingDelete && (
        <ConfirmDelete
          truckNumber={truck.truck_number}
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  );
}
