export function formatCapacity(value) {
  if (value === undefined || value === null) return "-";
  return `${Number(value).toLocaleString()} kg`;
}

export function formatCurrency(value) {
  if (value === undefined || value === null) return "-";
  return `₹${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function payloadPercentage(current, capacity) {
  if (!capacity || capacity <= 0) return 0;
  const pct = (Number(current) / Number(capacity)) * 100;
  return Math.min(100, Math.round(pct));
}

export function estimateFee(weightKg, ratePerKg) {
  if (!weightKg || !ratePerKg) return 0;
  return Math.round(Number(weightKg) * Number(ratePerKg) * 100) / 100;
}

export function formatStatusLabel(status) {
  if (!status) return "-";
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function filterTrucksBySearch(trucks, term) {
  if (!term) return trucks;
  const lower = term.toLowerCase();
  return trucks.filter(
    (t) =>
      t.truck_number?.toLowerCase().includes(lower) ||
      t.company?.toLowerCase().includes(lower) ||
      t.origin?.toLowerCase().includes(lower) ||
      t.destination?.toLowerCase().includes(lower) ||
      t.driver_id?.toLowerCase().includes(lower)
  );
}
