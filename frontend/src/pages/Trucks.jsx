import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle } from "lucide-react";
import { useTruckContext } from "../context/TruckContext";
import Loader from "../components/Loader";
import SearchBar from "../components/SearchBar";
import TruckTable from "../components/TruckTable";
import ConfirmDelete from "../components/ConfirmDelete";
import { TRUCK_STATUSES } from "../utils/constants";
import { filterTrucksBySearch } from "../utils/helpers";
import { useAuth } from "../context/AuthContext";

export default function Trucks() {
  const { trucks, loading, error, fetchTrucks, removeTruck } = useTruckContext();
  const { user } = useAuth();
  const canManage = user?.role === "admin";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    fetchTrucks();
  }, [fetchTrucks]);

  const filtered = filterTrucksBySearch(
    statusFilter ? trucks.filter((t) => t.status === statusFilter) : trucks,
    search
  );

  const handleDeleteConfirm = async () => {
    if (pendingDelete) {
      await removeTruck(pendingDelete.id);
      setPendingDelete(null);
    }
  };

  return (
    <div>
      <div className="trucks-toolbar">
        <SearchBar value={search} onChange={setSearch} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {TRUCK_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {canManage && <Link to="/trucks/add" className="btn btn-primary"><PlusCircle size={16} /> Add Truck</Link>}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <Loader />
      ) : (
        <TruckTable trucks={filtered} onDeleteRequest={setPendingDelete} canManage={canManage} />
      )}

      {pendingDelete && (
        <ConfirmDelete
          truckNumber={pendingDelete.truck_number}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
