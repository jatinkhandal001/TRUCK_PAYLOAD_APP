import api from "./api";

export const getAnalytics = () => api.get("/analytics/summary");
export const getNotifications = () => api.get("/notifications");
export const getUnreadNotificationCount = () => api.get("/notifications/unread-count");
export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.patch("/notifications/read-all");
export const getLocationHistory = (truckId, limit = 50) => api.get(`/trucks/${truckId}/locations`, { params: { limit } });
export const addLocation = (truckId, data) => api.post(`/trucks/${truckId}/locations`, data);
export const updateShipmentStatus = (id, status) => api.patch(`/shipments/${id}/status`, null, { params: { status } });