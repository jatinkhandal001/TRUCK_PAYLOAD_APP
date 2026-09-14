import api from "./api";

export const getTrucks = (params = {}) => api.get("/trucks", { params });

export const getTruckById = (id) => api.get(`/trucks/${id}`);

export const createTruck = (data) => api.post("/trucks", data);

export const updateTruck = (id, data) => api.patch(`/trucks/${id}`, data);

export const deleteTruck = (id) => api.delete(`/trucks/${id}`);
