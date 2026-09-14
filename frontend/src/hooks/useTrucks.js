import { useState, useCallback } from "react";
import * as truckApi from "../api/truckApi";

export default function useTrucks() {
  const [trucks, setTrucks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTrucks = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await truckApi.getTrucks(params);
      setTrucks(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to fetch trucks");
    } finally {
      setLoading(false);
    }
  }, []);

  const addTruck = useCallback(async (data) => {
    setError(null);
    try {
      const response = await truckApi.createTruck(data);
      setTrucks((prev) => [...prev, response.data]);
      return { success: true, data: response.data };
    } catch (err) {
      const message = err.response?.data?.detail || "Failed to create truck";
      setError(message);
      return { success: false, error: message };
    }
  }, []);

  const editTruck = useCallback(async (id, data) => {
    setError(null);
    try {
      const response = await truckApi.updateTruck(id, data);
      setTrucks((prev) => prev.map((t) => (t.id === id ? response.data : t)));
      return { success: true, data: response.data };
    } catch (err) {
      const message = err.response?.data?.detail || "Failed to update truck";
      setError(message);
      return { success: false, error: message };
    }
  }, []);

  const removeTruck = useCallback(async (id) => {
    setError(null);
    try {
      await truckApi.deleteTruck(id);
      setTrucks((prev) => prev.filter((t) => t.id !== id));
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || "Failed to delete truck";
      setError(message);
      return { success: false, error: message };
    }
  }, []);

  return {
    trucks,
    loading,
    error,
    fetchTrucks,
    addTruck,
    editTruck,
    removeTruck,
  };
}
