import axios from "axios";

export const addProduct = (payload) => {
  const token = localStorage.getItem("token");

  return axios.post(
    `${import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, "")}/products`,
    payload,
    {
      withCredentials: true,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
};