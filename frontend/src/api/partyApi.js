import api from "./api";

export const getDrivers = () => api.get("/drivers");
export const createDriver = (data) => api.post("/drivers", data);
export const getCustomers = () => api.get("/customers");
export const createCustomer = (data) => api.post("/customers", data);
