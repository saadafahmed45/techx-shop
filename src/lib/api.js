import axios from "axios";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://techx-server-tau.vercel.app";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
