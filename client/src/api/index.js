// Resource API modules. Each function returns the unwrapped { success, data, message }.
import api from './client.js';

export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (payload) => api.post('/auth/register', payload),
  me: () => api.get('/auth/me'),
  forgot: (email) => api.post('/auth/forgot-password', { email }),
  reset: (payload) => api.post('/auth/reset-password', payload),
};

export const studentApi = {
  getMe: () => api.get('/students/me'),
  updateMe: (payload) => api.put('/students/me', payload),
  uploadResume: (file) => {
    const fd = new FormData();
    fd.append('resume', file);
    return api.post('/students/me/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  list: (params) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
};

export const companyApi = {
  list: (params) => api.get('/companies', { params }),
  getMe: () => api.get('/companies/me'),
  get: (id) => api.get(`/companies/${id}`),
  create: (payload) => api.post('/companies', payload),
  update: (id, payload) => api.put(`/companies/${id}`, payload),
  deactivate: (id) => api.delete(`/companies/${id}`),
};

export const driveApi = {
  list: (params) => api.get('/drives', { params }),
  get: (id) => api.get(`/drives/${id}`),
  create: (payload) => api.post('/drives', payload),
  update: (id, payload) => api.put(`/drives/${id}`, payload),
  remove: (id) => api.delete(`/drives/${id}`),
};

export const applicationApi = {
  apply: (driveId) => api.post('/applications', { driveId }),
  mine: () => api.get('/applications/me'),
  forDrive: (driveId, params) => api.get(`/applications/drive/${driveId}`, { params }),
  get: (id) => api.get(`/applications/${id}`),
  updateStatus: (id, status, note) => api.patch(`/applications/${id}/status`, { status, note }),
  updateRound: (id, payload) => api.patch(`/applications/${id}/round`, payload),
  withdraw: (id) => api.delete(`/applications/${id}`),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const announcementApi = {
  list: (params) => api.get('/announcements', { params }),
  create: (payload) => api.post('/announcements', payload),
  update: (id, payload) => api.put(`/announcements/${id}`, payload),
  remove: (id) => api.delete(`/announcements/${id}`),
};

export const adminApi = {
  stats: (params) => api.get('/admin/stats', { params }),
  listUsers: (params) => api.get('/admin/users', { params }),
  toggleActive: (id, isActive) => api.patch(`/admin/users/${id}/active`, { isActive }),
  companyDashboard: () => api.get('/admin/dashboard/company'),
  studentDashboard: () => api.get('/admin/dashboard/student'),
  exportUrl: '/api/admin/export/placements.csv',
};

export const aiApi = {
  status: () => api.get('/ai/status'),
  parseResume: () => api.post('/ai/resume/parse'),
  applyParsed: (parsed) => api.post('/ai/resume/apply', { parsed }),
  scoreResume: (targetRole) => api.post('/ai/resume/score', { targetRole }),
  recommendations: () => api.get('/ai/recommendations'),
  rankApplicants: (driveId) => api.post(`/ai/drives/${driveId}/rank-applicants`),
  generateJD: (payload) => api.post('/ai/jd/generate', payload),
  interviewPrep: (payload) => api.post('/ai/interview-prep', payload),
  skillGap: (targetRole) => api.post('/ai/skill-gap', { targetRole }),
  coverLetter: (driveId) => api.post('/ai/cover-letter', { driveId }),
  chat: (question) => api.post('/ai/chat', { question }),
  analyticsNarrative: (params) => api.get('/ai/analytics-narrative', { params }),
};
