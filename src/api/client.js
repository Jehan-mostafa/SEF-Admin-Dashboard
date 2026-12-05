import axios from "axios";
import { clearToken, getToken } from "../features/auth/authStorage";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "https://e-commerce-api-3wara.vercel.app",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// An expired or rejected token sends the user back to the login page.
// Requests made by the auth flow itself pass skipAuthRedirect and handle 401 on their own.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.skipAuthRedirect &&
      window.location.pathname !== "/login"
    ) {
      clearToken();
      window.location.replace("/login");
    }

    return Promise.reject(error);
  },
);

export default api;
