import api from "./client";

export const addProduct = (payload) => api.post("/products", payload);
