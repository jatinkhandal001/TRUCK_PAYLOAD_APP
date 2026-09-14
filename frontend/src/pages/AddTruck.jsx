import { ArrowLeft, BadgeCheck, Gauge, MapPinned } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import TruckForm from "../components/TruckForm";
import { useTruckContext } from "../context/TruckContext";

export default function AddTruck() {
  const { addTruck } = useTruckContext();
  const navigate = useNavigate();

  const handleSubmit = async (data) => {
    const result = await addTruck(data);
    if (result.success) {
      navigate(`/trucks/${result.data.id}`);
    }
    return result;
  };

  return (
    <div className="form-page">
      <div className="page-heading form-page-heading"><div><Link to="/trucks" className="back-link"><ArrowLeft size={15} /> Fleet overview</Link><span className="section-kicker">Fleet intake</span><h1>Put a new truck to work.</h1><p>Create a reliable source of truth for this vehicle, its route, and the capacity it brings online.</p></div><div className="form-page-mark"><TruckMark /></div></div>
      <div className="form-layout"><TruckForm onSubmit={handleSubmit} submitLabel="Add Truck" /><aside className="form-aside"><span className="section-kicker">Before you launch</span><h2>Make every booking count.</h2><p>Accurate capacity and route data makes shared loads easier to discover and keeps dispatch decisions sharp.</p><div className="form-benefit"><Gauge size={17} /><span><strong>Smart capacity</strong><small>Payload is reserved automatically as bookings are confirmed.</small></span></div><div className="form-benefit"><MapPinned size={17} /><span><strong>Route visibility</strong><small>Customers can find this truck by origin, destination, and rate.</small></span></div><div className="form-benefit"><BadgeCheck size={17} /><span><strong>Ready for dispatch</strong><small>You can change status and driver details anytime.</small></span></div></aside></div>
    </div>
  );
}

function TruckMark() {
  return <div className="truck-mark"><span /><span /><span /></div>;
}
