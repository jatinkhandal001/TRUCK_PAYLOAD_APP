import { useEffect, useState } from "react";
import * as adminApi from "../api/adminApi";
import { TRUCK_STATUSES, TRUCK_TYPES } from "../utils/constants";

const emptyTruck = {
  truck_number: "",
  truck_type: TRUCK_TYPES[0],
  capacity: "",
  status: "active",
  driver_id: "",
  origin: "",
  destination: "",
  rate_per_kg: "",
  company: "",
  departure_date: "",
  insurance_expiry: "",
  permit_expiry: "",
};

export default function TruckForm({ initialData, onSubmit, submitLabel = "Save truck" }) {
  const [form, setForm] = useState({ ...emptyTruck, ...initialData });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [drivers, setDrivers] = useState([]);

  useEffect(() => {
    adminApi.getUsers().then((res) => setDrivers(res.data.filter((u) => u.role === "driver" && u.is_active))).catch(() => setDrivers([]));
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    const payload = {
      ...form,
      capacity: Number(form.capacity),
      rate_per_kg: Number(form.rate_per_kg),
    };

    // current_payload is server-computed from bookings, never sent on
    // create/edit — stripping it here keeps the form safe to reuse for
    // edits even though TruckResponse includes it.
    for (const key of ["departure_date", "insurance_expiry", "permit_expiry"]) payload[key] = form[key] || null;
    delete payload.current_payload;
    delete payload.available_capacity;
    delete payload.id;

    const result = await onSubmit(payload);
    setSubmitting(false);

    if (!result?.success) {
      setFormError(result?.error || "Something went wrong");
    }
  };

  return (
    <form className="truck-form card" onSubmit={handleSubmit}>
      {formError && <div className="error-banner" role="alert">{formError}</div>}

      <div className="form-block">
        <div className="form-block-heading"><span className="form-step">01</span><div><h2>Truck identity</h2><p>Help customers recognise the vehicle at a glance.</p></div></div>
        <div className="truck-form-grid">
          <div className="field"><label htmlFor="truck-number">Truck number</label><input id="truck-number" value={form.truck_number} onChange={handleChange("truck_number")} placeholder="e.g. RJ14AB1234" required /><small className="field-hint">Use the registration number shown on the vehicle.</small></div>
          <div className="field"><label htmlFor="truck-type">Truck type</label><select id="truck-type" value={form.truck_type} onChange={handleChange("truck_type")}>{TRUCK_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select></div>
          <div className="field"><label htmlFor="company">Operating company</label><input id="company" value={form.company} onChange={handleChange("company")} placeholder="e.g. Northline Logistics" required /></div>
          <div className="field"><label htmlFor="driver-id">Assigned driver</label><select id="driver-id" value={form.driver_id} onChange={handleChange("driver_id")} required><option value="">Select a driver</option>{form.driver_id && !drivers.some((d) => d.id === form.driver_id) && <option value={form.driver_id}>{form.driver_id}</option>}{drivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.email})</option>)}</select><small className="field-hint">Only users with the Driver role appear here. Create one under Users &amp; access.</small></div>
        </div>
      </div>

      <div className="form-block">
        <div className="form-block-heading"><span className="form-step">02</span><div><h2>Capacity and pricing</h2><p>These values power search results and booking estimates.</p></div></div>
        <div className="truck-form-grid">
          <div className="field"><label htmlFor="capacity">Total capacity (kg)</label><input id="capacity" type="number" min="1" inputMode="decimal" value={form.capacity} onChange={handleChange("capacity")} placeholder="20000" required /><small className="field-hint">Maximum cargo this truck can safely carry.</small></div>
          <div className="field"><label htmlFor="rate">Rate per kg (₹)</label><input id="rate" type="number" min="0.01" step="0.01" inputMode="decimal" value={form.rate_per_kg} onChange={handleChange("rate_per_kg")} placeholder="15" required /><small className="field-hint">Customers see this rate before they book.</small></div>
        </div>
      </div>

      <div className="form-block">
        <div className="form-block-heading"><span className="form-step">03</span><div><h2>Route and availability</h2><p>Accurate routes help the right companies find your truck.</p></div></div>
        <div className="truck-form-grid">
          <div className="field"><label htmlFor="origin">Origin</label><input id="origin" value={form.origin} onChange={handleChange("origin")} placeholder="e.g. Jaipur" required /></div>
          <div className="field"><label htmlFor="destination">Destination</label><input id="destination" value={form.destination} onChange={handleChange("destination")} placeholder="e.g. Delhi" required /></div>
          <div className="field"><label htmlFor="status">Availability status</label><select id="status" value={form.status} onChange={handleChange("status")}>{TRUCK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select><small className="field-hint">Only active and on-route trucks can receive bookings.</small></div>
          <div className="field"><label htmlFor="departure">Departure date</label><input id="departure" type="date" value={form.departure_date || ""} onChange={handleChange("departure_date")} /><small className="field-hint">Optional. Lets companies search by date.</small></div>
          <div className="field"><label htmlFor="insurance">Insurance expiry</label><input id="insurance" type="date" value={form.insurance_expiry || ""} onChange={handleChange("insurance_expiry")} /></div>
          <div className="field"><label htmlFor="permit">Permit expiry</label><input id="permit" type="date" value={form.permit_expiry || ""} onChange={handleChange("permit_expiry")} /><small className="field-hint">You get a dashboard alert 30 days before expiry.</small></div>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
