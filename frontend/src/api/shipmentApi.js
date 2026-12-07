import api from "./api";

export const getShipments = (params = {}) => api.get("/shipments", { params });

export const getShipmentById = (id) => api.get(`/shipments/${id}`);

export const createShipment = (data) => api.post("/shipments", data);

export const cancelShipment = (id) => api.delete(`/shipments/${id}`);
export const acceptBooking = (id) => api.post(`/shipments/${id}/accept`);
export const rejectBooking = (id, reason) => api.post(`/shipments/${id}/reject`, null, { params: reason ? { reason } : {} });
