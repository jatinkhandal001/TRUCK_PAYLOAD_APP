import api from "./api";

export const getUsers = () => api.get("/admin/users");
export const createUser = (data) => api.post("/admin/users", data);
export const updateUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role });
export const updateUser = (id, data) => api.patch(`/admin/users/${id}`, data);
