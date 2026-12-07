import { useEffect, useState } from "react";
import { Calculator, CheckCircle2, CircleDollarSign, Search, Truck as TruckIcon, X } from "lucide-react";
import * as truckApi from "../api/truckApi";
import * as shipmentApi from "../api/shipmentApi";
import * as extrasApi from "../api/extrasApi";
import Loader from "../components/Loader";
import TruckStatus from "../components/TruckStatus";
import { formatCapacity, formatCurrency, estimateFee } from "../utils/helpers";
import { TRUCK_TYPES } from "../utils/constants";
import { useAuth } from "../context/AuthContext";

const emptySearch = { origin: "", destination: "", weight_kg: "", max_rate_per_kg: "", truck_type: "", status: "active", departure_date: "", sort: "price", favorites_only: false };

export default function FindTruck({ pageMode = "find" }) {
  const { user } = useAuth();
  const [searchForm, setSearchForm] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return { ...emptySearch, origin: params.get("origin") || "", destination: params.get("destination") || "", weight_kg: params.get("weight_kg") || "" };
  });
  const [results, setResults] = useState(null);
  const [favorites, setFavorites] = useState([]);
  useEffect(() => { extrasApi.getFavorites().then((r) => setFavorites(r.data)).catch(() => {}); }, []);
  const toggleFavorite = async (truckId) => {
    try {
      const { data } = await extrasApi.toggleFavorite(truckId);
      setFavorites((prev) => data.favorite ? [...prev, truckId] : prev.filter((id) => id !== truckId));
    } catch { setError("Unable to update favorites"); }
  };
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [bookingType, setBookingType] = useState("partial");
  const [requestedCapacity, setRequestedCapacity] = useState("");
  const [bookingCompany, setBookingCompany] = useState("");
  const [cargoDescription, setCargoDescription] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [bookingError, setBookingError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => setSearchForm((previous) => ({ ...previous, [field]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));

  const handleSearch = async (event) => {
    event?.preventDefault();
    setLoading(true);
    setError(null);
    setBookingSuccess(null);
    const params = {};
    if (searchForm.origin) params.origin = searchForm.origin;
    if (searchForm.destination) params.destination = searchForm.destination;
    if (searchForm.weight_kg) params.min_available_capacity = Number(searchForm.weight_kg);
    if (searchForm.max_rate_per_kg) params.max_rate_per_kg = Number(searchForm.max_rate_per_kg);
    if (searchForm.truck_type) params.truck_type = searchForm.truck_type;
    if (searchForm.status) params.status = searchForm.status;
    if (searchForm.departure_date) params.departure_date = searchForm.departure_date;
    try {
      const response = await truckApi.getTrucks(params);
      const sorters = { price: (a, b) => a.rate_per_kg - b.rate_per_kg, space: (a, b) => b.available_capacity - a.available_capacity, name: (a, b) => String(a.truck_number).localeCompare(String(b.truck_number)) };
      setResults([...response.data].sort(sorters[searchForm.sort] || sorters.price));
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "We could not find trucks right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("origin") || params.has("destination") || params.has("weight_kg")) handleSearch({ preventDefault: () => {} });
    // Search once when the dashboard passes a quick-search query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openBooking = (truck) => {
    setSelectedTruck(truck);
    setBookingType("partial");
    setRequestedCapacity(searchForm.weight_kg || "");
    setBookingCompany(user?.name || "");
    setCargoDescription("");
    setPickupDate("");
    setBookingError(null);
  };

  const closeBooking = () => {
    if (!submitting) setSelectedTruck(null);
  };

  const requestedWeight = selectedTruck ? bookingType === "full" ? selectedTruck.available_capacity : Number(requestedCapacity || 0) : 0;
  const estimatedPrice = selectedTruck ? estimateFee(requestedWeight, selectedTruck.rate_per_kg) : 0;
  const weightIsValid = Boolean(selectedTruck && requestedWeight > 0 && requestedWeight <= selectedTruck.available_capacity);
  const bookingIsValid = weightIsValid && bookingCompany.trim().length > 0;

  const availableReason = (truck) => {
    if (!["active", "on_route"].includes(truck.status)) return "Currently unavailable";
    if (truck.available_capacity <= 0) return "No capacity available";
    return "Book now";
  };

  return (
    <div className={`find-truck-page ${pageMode === "book" ? "book-truck-page" : ""}`}>
      <div className="search-intro"><span className="section-kicker">Capacity marketplace</span><h1>{pageMode === "book" ? "Book space for your next load." : "Find space for your next load."}</h1><p>Tell us where your cargo is going and how much space you need. We will show the best available options first.</p></div>
      <div className="card search-panel">
        <div className="search-panel-heading"><div><h2>Search available trucks</h2><p>Start with a route, then narrow by capacity, type, or price.</p></div><span className="search-step">Search</span></div>
        <form onSubmit={handleSearch}>
          <div className="truck-form-grid">
            <div className="field"><label htmlFor="search-origin">From</label><input id="search-origin" value={searchForm.origin} onChange={handleChange("origin")} placeholder="e.g. Jaipur" /></div>
            <div className="field"><label htmlFor="search-destination">To</label><input id="search-destination" value={searchForm.destination} onChange={handleChange("destination")} placeholder="e.g. Delhi" /></div>
            <div className="field"><label htmlFor="search-weight">Cargo weight (kg)</label><input id="search-weight" type="number" min="1" value={searchForm.weight_kg} onChange={handleChange("weight_kg")} placeholder="e.g. 5000" /><small className="field-hint">Optional for now. You can choose the exact amount after selecting a truck.</small></div>
            <div className="field"><label htmlFor="search-rate">Maximum rate per kg (₹)</label><input id="search-rate" type="number" min="0" step="0.01" value={searchForm.max_rate_per_kg} onChange={handleChange("max_rate_per_kg")} placeholder="Optional" /></div>
            <div className="field"><label htmlFor="search-type">Truck type</label><select id="search-type" value={searchForm.truck_type} onChange={handleChange("truck_type")}><option value="">Any type</option>{TRUCK_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select></div>
            <div className="field"><label htmlFor="search-status">Route status</label><select id="search-status" value={searchForm.status} onChange={handleChange("status")}><option value="">Any bookable route</option><option value="active">Active</option><option value="on_route">On route</option></select></div>
            <div className="field"><label htmlFor="search-departure">Departure date</label><input id="search-departure" type="date" value={searchForm.departure_date} onChange={handleChange("departure_date")} /></div>
            <div className="field"><label htmlFor="search-sort">Sort by</label><select id="search-sort" value={searchForm.sort} onChange={handleChange("sort")}><option value="price">Lowest price</option><option value="space">Most space</option><option value="name">Truck number</option></select></div>
            <div className="field"><label htmlFor="search-fav">Favorites</label><label><input id="search-fav" type="checkbox" checked={searchForm.favorites_only} onChange={handleChange("favorites_only")} /> Show favorites only</label></div>
          </div>
          <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={loading}><Search size={16} />{loading ? "Searching..." : "Show available trucks"}</button></div>
        </form>
      </div>

      {bookingSuccess && <div className="success-banner booking-success"><CheckCircle2 size={17} />{bookingSuccess}</div>}
      {error && <div className="error-banner" role="alert">{error}</div>}
      {loading && <Loader />}
      {results && !loading && <div className="truck-results">
        {(searchForm.favorites_only ? results.filter((t) => favorites.includes(t.id)) : results).length === 0 ? <div className="empty-search"><div className="empty-search-icon"><Search size={22} /></div><h2>No matching trucks yet</h2><p>Try a nearby route, reduce the cargo weight, or remove one of the filters.</p><button className="btn btn-secondary" onClick={() => { setSearchForm(emptySearch); setResults(null); }}>Clear filters</button></div> : (searchForm.favorites_only ? results.filter((t) => favorites.includes(t.id)) : results).map((truck) => {
          const canBook = ["active", "on_route"].includes(truck.status) && truck.available_capacity > 0;
          const utilization = truck.capacity ? Math.min(100, Math.round((truck.current_payload / truck.capacity) * 100)) : 0;
          return <article className="available-truck-card" key={truck.id}>
            <div className="available-truck-top"><div className="truck-identity"><div className="truck-icon"><TruckIcon size={20} /></div><div><strong>{truck.truck_number}</strong><span>{truck.truck_type} · {truck.company}</span></div></div><span><button type="button" className="btn btn-secondary" aria-pressed={favorites.includes(truck.id)} title="Toggle favorite" onClick={() => toggleFavorite(truck.id)}>{favorites.includes(truck.id) ? "★" : "☆"}</button> <TruckStatus status={truck.status} /></span></div>
            {truck.departure_date && <div className="capacity-caption"><span>Departs {truck.departure_date}</span></div>}
            <div className="route-line"><span>{truck.origin}</span><i /><span>{truck.destination}</span></div>
            <div className="truck-facts"><div><span>Total capacity</span><strong>{formatCapacity(truck.capacity)}</strong></div><div><span>Currently booked</span><strong>{formatCapacity(truck.current_payload)}</strong></div><div className="fact-highlight"><span>Available now</span><strong>{formatCapacity(truck.available_capacity)}</strong></div><div><span>Rate</span><strong>{formatCurrency(truck.rate_per_kg)}<small>/kg</small></strong></div></div>
            <div className="capacity-track"><span style={{ width: `${utilization}%` }} /></div><div className="capacity-caption"><span>{utilization}% booked</span><span>{canBook ? "Ready to book" : availableReason(truck)}</span></div>
            <button className="btn btn-primary book-now-button" disabled={!canBook} onClick={() => openBooking(truck)}>{canBook ? "Book now" : availableReason(truck)}</button>
          </article>;
        })}
      </div>}

      {selectedTruck && <div className="booking-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeBooking()}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <div className="booking-modal-header"><div><span className="section-kicker">Quick booking</span><h2 id="booking-title">Book {selectedTruck.truck_number}</h2></div><button className="modal-close" onClick={closeBooking} aria-label="Close booking"><X size={19} /></button></div>
        <div className="booking-truck-summary"><div><strong>{selectedTruck.origin} <span>to</span> {selectedTruck.destination}</strong><small>{selectedTruck.truck_type} · {selectedTruck.company}</small></div><div className="booking-availability"><span>Available capacity</span><strong>{formatCapacity(selectedTruck.available_capacity)}</strong><small>{formatCurrency(selectedTruck.rate_per_kg)} / kg</small></div></div>
        <div className="booking-modal-body"><h3>Choose your booking type</h3><div className="booking-type-options"><button className={`booking-type-card ${bookingType === "partial" ? "selected" : ""}`} onClick={() => { setBookingType("partial"); setRequestedCapacity(searchForm.weight_kg || ""); }}><Calculator size={22} /><span><strong>Partial booking</strong><small>Book only the capacity your cargo needs.</small></span><i>{bookingType === "partial" ? "Selected" : ""}</i></button><button className={`booking-type-card ${bookingType === "full" ? "selected" : ""}`} onClick={() => { setBookingType("full"); setRequestedCapacity(String(selectedTruck.available_capacity)); }}><CircleDollarSign size={22} /><span><strong>Full truck booking</strong><small>Book all remaining capacity in this truck.</small></span><i>{bookingType === "full" ? "Selected" : ""}</i></button></div>
          {bookingType === "partial" && <div className="field booking-weight-field"><label htmlFor="booking-weight">Required cargo weight (kg)</label><input id="booking-weight" autoFocus type="number" min="1" max={selectedTruck.available_capacity} value={requestedCapacity} onChange={(event) => setRequestedCapacity(event.target.value)} placeholder="e.g. 5000" />{requestedCapacity && Number(requestedCapacity) > selectedTruck.available_capacity && <small className="booking-validation">Only {formatCapacity(selectedTruck.available_capacity)} capacity is currently available.</small>}{requestedCapacity && Number(requestedCapacity) <= 0 && <small className="booking-validation">Enter a cargo weight greater than 0.</small>}</div>}
          <div className="field"><label htmlFor="booking-cargo">Cargo description (optional)</label><input id="booking-cargo" maxLength="300" value={cargoDescription} onChange={(event) => setCargoDescription(event.target.value)} placeholder="e.g. 40 cartons of packaged food" /></div><div className="field"><label htmlFor="booking-pickup">Pickup date (optional)</label><input id="booking-pickup" type="date" min={new Date().toISOString().slice(0, 10)} value={pickupDate} onChange={(event) => setPickupDate(event.target.value)} /></div><div className="field"><label htmlFor="booking-company">Booking account</label><input id="booking-company" value={bookingCompany} readOnly aria-describedby="booking-company-help" /><small id="booking-company-help" className="field-hint">Bookings are always created under your signed-in company account.</small></div>
          <div className="booking-summary"><div><span>Booking type</span><strong>{bookingType === "full" ? "Full truck" : "Partial load"}</strong></div><div><span>Requested capacity</span><strong>{formatCapacity(requestedWeight)}</strong></div><div><span>Rate per kg</span><strong>{formatCurrency(selectedTruck.rate_per_kg)}</strong></div><div className="summary-total"><span>Estimated price</span><strong>{formatCurrency(estimatedPrice)}</strong></div></div>
          {bookingError && <div className="error-banner" role="alert">{bookingError}</div>}
        </div><div className="booking-modal-footer"><button className="btn btn-secondary" onClick={closeBooking} disabled={submitting}>Cancel</button><button className="btn btn-primary" disabled={!bookingIsValid || submitting} onClick={async () => { setSubmitting(true); setBookingError(null); try { const response = await shipmentApi.createShipment({ truck_id: selectedTruck.id, company: bookingCompany.trim(), requested_capacity: requestedWeight, booking_type: bookingType, cargo_description: cargoDescription || null, pickup_date: pickupDate || null }); setBookingSuccess(`Booking request submitted for ${formatCapacity(response.data.weight_kg)} on ${selectedTruck.truck_number}.`); setSelectedTruck(null); await handleSearch(); } catch (requestError) { setBookingError(requestError.response?.data?.detail || "Unable to create booking. The truck may have just been booked by someone else."); await handleSearch(); } finally { setSubmitting(false); } }}>{submitting ? "Submitting booking..." : "Confirm booking"}</button></div>
      </section></div>}
    </div>
  );
}
