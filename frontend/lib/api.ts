import axios from "axios";

// All calls go through the Next.js rewrite proxy (/api -> api:5173/api).
// This keeps the browser on the same origin (no CORS needed); the Next.js
// server forwards requests to the API container on the compose network.
export const api = axios.create({
  baseURL: "/api",
});

// Attach the JWT to every request if present.
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("erp_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("erp_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);
