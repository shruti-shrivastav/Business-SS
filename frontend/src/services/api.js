import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ss_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ss_token');
      if (window.location.pathname.startsWith('/admin') && 
          !window.location.pathname.includes('/login')) {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error);
  }
);

// ==========================================
// PUBLIC API
// ==========================================

export const getProjects = (category) => {
  const params = category ? { category } : {};
  return api.get('/projects', { params });
};

export const getProject = (id) => api.get(`/projects/${id}`);

export const submitContact = (data) => api.post('/contact', data);

// ==========================================
// ADMIN API
// ==========================================

export const login = (credentials) => api.post('/auth/login', credentials);

export const checkAuth = () => api.get('/auth/me');

export const createProject = (data) => api.post('/projects', data);

export const updateProject = (id, data) => api.put(`/projects/${id}`, data);

export const deleteProject = (id) => api.delete(`/projects/${id}`);

export const uploadProjectImage = (projectId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post(`/projects/${projectId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const deleteProjectImage = (projectId, imageId) =>
  api.delete(`/projects/${projectId}/images/${imageId}`);

export const reorderProjectImages = (projectId, imageIds) =>
  api.put(`/projects/${projectId}/images/reorder`, { imageIds });

export const getEnquiries = () => api.get('/enquiries');

export const updateEnquiryStatus = (id, status) =>
  api.patch(`/enquiries/${id}/status`, { status });

export default api;
