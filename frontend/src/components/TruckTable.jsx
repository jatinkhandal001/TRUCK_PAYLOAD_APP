import { Link } from "react-router-dom";
import { Eye, Pencil, Trash2 } from "lucide-react";
import TruckStatus from "./TruckStatus";
import { formatCapacity, formatCurrency } from "../utils/helpers";

export default function TruckTable({ trucks, onDeleteRequest }) {
  if (trucks.length === 0) {
    return <p>No trucks match your current filters.</p>;
  }

  return (
    <div className="trucks-table-wrapper">
      <table className="trucks-table">
        <thead>
          <tr>
            <th>Truck Number</th>
            <th>Route</th>
            <th>Capacity</th>
            <th>Available</th>
            <th>Rate/kg</th>
            <th>Status</th>
            <th>Company</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {trucks.map((truck) => (
            <tr key={truck.id}>
              <td>{truck.truck_number}</td>
              <td>{truck.origin} → {truck.destination}</td>
              <td>{formatCapacity(truck.capacity)}</td>
              <td>{formatCapacity(truck.available_capacity)}</td>
              <td>{formatCurrency(truck.rate_per_kg)}</td>
              <td>
                <TruckStatus status={truck.status} />
              </td>
              <td>{truck.company}</td>
              <td>
                <div className="row-actions">
                  <Link to={`/trucks/${truck.id}`} title="View">
                    <Eye size={16} />
                  </Link>
                  <Link to={`/trucks/${truck.id}/edit`} title="Edit">
                    <Pencil size={16} />
                  </Link>
                  <button title="Delete" onClick={() => onDeleteRequest(truck)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
