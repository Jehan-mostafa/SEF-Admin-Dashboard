import api from "./axios";

// Get all carts
export const fetchCart = () => api.get("/carts");

// Other cart operations are not confirmed yet
