import axios from "axios";
export const API_ORIGIN = import.meta.env.VITE_API_URL || "";
const api = axios.create({ baseURL: `${API_ORIGIN}/api` });
api.interceptors.request.use((c) => {
  const token = localStorage.getItem("token");
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && localStorage.getItem("token")) window.dispatchEvent(new Event("session-expired"));
  return Promise.reject(e);
});
export const imageUrl = (p) => (p?.startsWith("http") ? p : `${API_ORIGIN}${p}`);
export const errorText = (e) => e.response?.data?.message || e.message;
export const formData = (o) => {
  const f = new FormData();
  Object.entries(o).forEach(([k, v]) => v != null && v !== "" && f.append(k, v));
  return f;
};
export default api;
