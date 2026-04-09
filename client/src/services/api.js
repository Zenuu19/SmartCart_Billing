import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
});

export async function fetchDashboardSummary() {
  const { data } = await api.get("/dashboard/summary");
  return data;
}

export async function fetchTrolleyItems(trolleyId) {
  const { data } = await api.get(`/cart-items/trolley/${trolleyId}`);
  return data;
}

export async function fetchTrolleyIds() {
  const { data } = await api.get("/cart-items/trolleys");
  return data;
}

export async function updateQuantity(itemId, quantity) {
  const { data } = await api.patch(`/cart-items/${itemId}/quantity`, { quantity });
  return data;
}

export async function deleteItem(itemId) {
  const { data } = await api.delete(`/cart-items/${itemId}`);
  return data;
}

export async function addItem(payload) {
  const { data } = await api.post("/cart-items", payload);
  return data;
}

export async function checkout(payload) {
  const { data } = await api.post("/bills/checkout", payload);
  return data;
}

export async function createRazorpayOrder(payload) {
  const { data } = await api.post("/bills/razorpay/order", payload);
  return data;
}

export async function verifyRazorpayPayment(payload) {
  const { data } = await api.post("/bills/razorpay/verify", payload);
  return data;
}

export async function fetchBills(filters = {}) {
  const params = {};

  if (filters.mobile) params.mobile = filters.mobile;
  if (filters.paymentStatus) params.paymentStatus = filters.paymentStatus;
  if (filters.trolleyId) params.trolleyId = filters.trolleyId;
  if (filters.sessionId) params.sessionId = filters.sessionId;

  const { data } = await api.get("/bills", { params });
  return data;
}

export async function fetchStoreProfile() {
  const { data } = await api.get("/store/profile");
  return data;
}

export async function updateStoreProfile(payload) {
  const { data } = await api.put("/store/profile", payload);
  return data;
}

export async function searchCustomers(query = "") {
  const { data } = await api.get("/customers", { params: { query } });
  return data;
}

export async function searchProducts(query = "") {
  const { data } = await api.get("/products", { params: { query } });
  return data;
}
