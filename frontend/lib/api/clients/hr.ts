// hr client
import { api } from '../../api';

export const hrApi = {
  listEmployees: () => api.get('/hr/employees'),
  createEmployee: (data: any) => api.post('/hr/employees', data),
  listDepartments: () => api.get('/hr/departments'),
  listLeaveRequests: () => api.get('/hr/leave-requests'),
};