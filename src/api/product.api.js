import api from "./axios";

// Get all products
export const fetchProducts = (params) => api.get("/products", { params });

// Search products
export const searchProducts = (params) =>
  api.get("/products/search", { params });

// Get single product
export const getProduct = (id) => api.get(`/products/${id}`);

// Add product
export const addProduct = (payload) => {
  if (payload instanceof FormData) {
    return api.post("/products", payload, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  }
  return api.post("/products", payload);
};

// Update product
export const updateProduct = (id, payload) =>
  api.patch(`/products/update/${id}`, payload);

// Delete product
export const deleteProduct = (id) => api.delete(`/products/${id}`);
