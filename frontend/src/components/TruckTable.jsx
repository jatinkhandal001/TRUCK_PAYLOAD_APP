import { Link } from "react-router-dom";
import { Eye, Pencil, Trash2 } from "lucide-react";
import TruckStatus from "./TruckStatus";
import { formatCapacity, formatCurrency } from "../utils/helpers";

export default function TruckTable({ trucks, onDeleteRequest, canManage = true }) {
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
              <td data-label="Truck">{truck.truck_number}</td>
              <td data-label="Route">{truck.origin} → {truck.destination}</td>
              <td data-label="Capacity">{formatCapacity(truck.capacity)}</td>
              <td data-label="Available">{formatCapacity(truck.available_capacity)}</td>
              <td data-label="Rate/kg">{formatCurrency(truck.rate_per_kg)}</td>
              <td data-label="Status">
                <TruckStatus status={truck.status} />
              </td>
              <td data-label="Company">{truck.company}</td>
              <td data-label="Actions">
                <div className="row-actions">
                  <Link to={`/trucks/${truck.id}`} title="View">
                    <Eye size={16} />
                  </Link>
                  {canManage && <Link to={`/trucks/${truck.id}/edit`} title="Edit"><Pencil size={16} /></Link>}
                  {canManage && <button title="Delete" onClick={() => onDeleteRequest(truck)}><Trash2 size={16} /></button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
