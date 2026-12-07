import api from "./api";

export const getMaintenance = (truckId) => api.get(`/trucks/${truckId}/maintenance`);
export const addMaintenance = (truckId, data) => api.post(`/trucks/${truckId}/maintenance`, data);
export const deleteMaintenance = (id) => api.delete(`/maintenance/${id}`);
export const getExpenseReport = (truckId) => api.get(`/trucks/${truckId}/expenses`);
export const addExpense = (truckId, data) => api.post(`/trucks/${truckId}/expenses`, data);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
export const getTruckReviews = (truckId) => api.get(`/trucks/${truckId}/reviews`);
export const addReview = (shipmentId, data) => api.post(`/shipments/${shipmentId}/review`, data);
export const getMyReviewed = () => api.get("/reviews/mine");
export const getFavorites = () => api.get("/favorites");
export const toggleFavorite = (truckId) => api.post(`/favorites/${truckId}`);
export const getAuditLogs = (limit = 100) => api.get("/admin/audit-logs", { params: { limit } });
export const deleteNotification = (id) => api.delete(`/notifications/${id}`);
export const clearNotifications = () => api.delete("/notifications");
export const getPublicTracking = (shipmentId) => api.get(`/public/track/${shipmentId}`);
