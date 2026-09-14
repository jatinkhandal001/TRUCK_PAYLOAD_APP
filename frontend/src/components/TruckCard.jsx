import { Link } from "react-router-dom";
import TruckStatus from "./TruckStatus";
import { formatCapacity, formatCurrency, payloadPercentage } from "../utils/helpers";

export default function TruckCard({ truck }) {
  const pct = payloadPercentage(truck.current_payload, truck.capacity);

  return (
    <Link to={`/trucks/${truck.id}`} className="truck-card">
      <div className="truck-card-header">
        <div>
          <div className="truck-card-number">{truck.truck_number}</div>
          <div className="truck-card-meta">
            {truck.truck_type} · {truck.company}
          </div>
        </div>
        <TruckStatus status={truck.status} />
      </div>

      <div className="truck-card-meta">
        {truck.origin} → {truck.destination} · {formatCurrency(truck.rate_per_kg)}/kg
      </div>

      <div>
        <div className="truck-card-meta" style={{ marginBottom: 4 }}>
          {formatCapacity(truck.current_payload)} / {formatCapacity(truck.capacity)} booked
        </div>
        <div className="payload-bar-track">
          <div className="payload-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </Link>
  );
}
