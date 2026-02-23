import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8088",
  headers: { "Content-Type": "application/json" },
});

// --- Auth ---
export const login = (username: string, password: string) =>
  api.post("/login", { username, password });

// --- Bookings ---
export const createBooking = (username: string, data: object) =>
  api.post(`/bookings?username=${username}`, data);

export const getMyBookings = (username: string) =>
  api.get(`/bookings/my?username=${username}`);

export const getBookingsInRange = (username: string, start: string, end: string) =>
  api.get(`/bookings?username=${username}&start_date=${start}&end_date=${end}`);

export const cancelBooking = (id: number, username: string) =>
  api.put(`/bookings/${id}/cancel?username=${username}`);

export const rescheduleBooking = (id: number, username: string, new_date: string) =>
  api.put(`/bookings/${id}/reschedule?username=${username}`, { new_date });

// --- Availability ---
export const getAvailability = (start: string, end: string) =>
  api.get(`/availability?start_date=${start}&end_date=${end}`);

// --- Admin ---
export const adminGetAllBookings = (username: string) =>
  api.get(`/admin/bookings?username=${username}`);

export const adminGetUserBookings = (username: string, target: string) =>
  api.get(`/admin/bookings/user/${target}?username=${username}`);

export const adminCancelBooking = (id: number, username: string) =>
  api.put(`/admin/bookings/${id}/cancel?username=${username}`);

export const adminModifyBooking = (id: number, username: string, data: object) =>
  api.put(`/admin/bookings/${id}?username=${username}`, data);

export const adminAvailabilitySummary = (username: string, start: string, end: string) =>
  api.get(`/admin/availability/summary?username=${username}&start_date=${start}&end_date=${end}`);

export default api;
