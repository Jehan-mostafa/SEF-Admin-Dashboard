import api from "./axios";

// Products come from the real API (base URL is set in .env -> VITE_API_URL).
export const fetchProducts = (params) => api.get("/products", { params });

export const getProduct = (id) => api.get(`/products/${id}`);

export const addToCart = (productId, quantity = 1) =>
  api.post("/cart/add", { productId, quantity });
