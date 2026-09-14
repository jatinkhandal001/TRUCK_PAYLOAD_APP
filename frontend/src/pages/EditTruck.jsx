import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as truckApi from "../api/truckApi";
import { useTruckContext } from "../context/TruckContext";
import Loader from "../components/Loader";
import TruckForm from "../components/TruckForm";

export default function EditTruck() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { editTruck } = useTruckContext();

  const [truck, setTruck] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    truckApi
      .getTruckById(id)
      .then((res) => {
        if (!ignore) setTruck(res.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.response?.data?.detail || "Truck not found");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleSubmit = async (data) => {
    const result = await editTruck(id, data);
    if (result.success) {
      navigate(`/trucks/${id}`);
    }
    return result;
  };

  if (loading) return <Loader />;
  if (error) return <div className="error-banner">{error}</div>;
  if (!truck) return null;

  return <TruckForm initialData={truck} onSubmit={handleSubmit} submitLabel="Save Changes" />;
}
