import api from "./axios";

// Get all admin orders
export const fetchOrders = (params) => api.get("/orders/admin", { params });

// Get single order
export const getOrder = (id) => api.get(`/orders/admin/${id}`);

// Update order status
export const updateOrder = (id, payload) =>
  api.patch(`/orders/admin/${id}/status`, {
    status: payload.status,
    ...(payload.adminNote ? { adminNote: payload.adminNote } : {}),
  });

// Delete order - endpoint not confirmed yet
export const deleteOrder = (id) => api.delete(`/orders/admin/${id}`);
