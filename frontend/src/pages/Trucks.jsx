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
  const [sortBy, setSortBy] = useState("");

  useEffect(() => {
    fetchTrucks();
  }, [fetchTrucks]);

  const filtered = filterTrucksBySearch(
    statusFilter ? trucks.filter((t) => t.status === statusFilter) : trucks,
    search
  );

  const sorters = { capacity: (a, b) => b.capacity - a.capacity, available: (a, b) => b.available_capacity - a.available_capacity, rate: (a, b) => a.rate_per_kg - b.rate_per_kg, number: (a, b) => String(a.truck_number).localeCompare(String(b.truck_number)) };
  const sorted = sortBy ? [...filtered].sort(sorters[sortBy]) : filtered;
  const exportCsv = () => {
    const cell = (v) => `"${String(v ?? "").replace(/"/g, "\"\"")}"`;
    const header = ["Truck", "Type", "Company", "Origin", "Destination", "Capacity kg", "Booked kg", "Rate per kg", "Status"];
    const rows = sorted.map((t) => [t.truck_number, t.truck_type, t.company, t.origin, t.destination, t.capacity, t.current_payload, t.rate_per_kg, t.status].map(cell).join(","));
    const url = URL.createObjectURL(new Blob([[header.map(cell).join(","), ...rows].join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url; link.download = "fleet.csv"; link.click();
    URL.revokeObjectURL(url);
  };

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
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort trucks"><option value="">Sort: default</option><option value="number">Truck number</option><option value="capacity">Largest capacity</option><option value="available">Most available space</option><option value="rate">Lowest rate</option></select>
        <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={sorted.length === 0}>Export CSV</button>
        {canManage && <Link to="/trucks/add" className="btn btn-primary"><PlusCircle size={16} /> Add Truck</Link>}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <Loader />
      ) : (
        <TruckTable trucks={sorted} onDeleteRequest={setPendingDelete} canManage={canManage} />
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
