import api from "./api";

export const getUsers = () => api.get("/admin/users");
export const createUser = (data) => api.post("/admin/users", data);
export const updateUser = (id, data) => api.patch(`/admin/users/${id}`, data);
