// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  timeout: 180000,
});

export const detect = (file, onProgress) => {
  const fd = new FormData();
  fd.append('file', file);
  return api.post('/api/predict', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && e.total && onProgress(Math.round(e.loaded/e.total*100)),
  });
};

export const getHistory  = p  => api.get('/api/history', { params: p });
export const getStats    = k  => api.get('/api/stats',   { headers: { 'X-Api-Key': k } });
export const deleteRec   = (id,k) => api.delete(`/api/history/${id}`, { headers: { 'X-Api-Key': k } });
export const healthCheck = ()  => api.get('/health');

export default api;
