import { formatStatusLabel } from "../utils/helpers";

export default function TruckStatus({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      {formatStatusLabel(status)}
    </span>
  );
}
