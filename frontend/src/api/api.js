import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const AuthAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateBudgets: (budgets) => api.put('/auth/budgets', { budgets })
};

export const ExpenseAPI = {
  list: (params) => api.get('/expenses', { params }),
  create: (data) => api.post('/expenses', data),
  update: (id, data) => api.put(`/expenses/${id}`, data),
  remove: (id) => api.delete(`/expenses/${id}`),
  suggestCategory: (data) => api.post('/expenses/suggest-category', data)
};

export const ReceiptAPI = {
  upload: (formData) =>
    api.post('/receipts/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
};

export const DashboardAPI = {
  monthly: (month, year) => api.get('/dashboard/monthly', { params: { month, year } }),
  yearly: (year) => api.get('/dashboard/yearly', { params: { year } })
};

export const ForecastAPI = {
  get: () => api.get('/forecast')
};

export const UPLOADS_BASE_URL = API_BASE_URL.replace(/\/api$/, '');

export default api;
