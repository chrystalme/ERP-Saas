// finance client
import { api } from '../../api';

export const financeApi = {
  listAccounts: () => api.get('/finance/accounts'),
  createAccount: (data: any) => api.post('/finance/accounts', data),
  listPostedEntries: () => api.get('/finance/journal-entries/posted'),
  listExpenseClaims: (status?: string) =>
    api.get('/finance/expense-claims', { params: { status } }),
  createExpenseClaim: (data: any) => api.post('/finance/expense-claims', data),
  addExpenseClaimLine: (claimId: string, data: any) =>
    api.post(`/finance/expense-claims/${claimId}/lines`, data),
  submitExpenseClaim: (claimId: string) =>
    api.post(`/finance/expense-claims/${claimId}/submit`),
  approveExpenseClaim: (claimId: string) =>
    api.post(`/finance/expense-claims/${claimId}/approve`),
  rejectExpenseClaim: (claimId: string, reason: string) =>
    api.post(`/finance/expense-claims/${claimId}/reject`, { reason }),
  payExpenseClaim: (claimId: string) =>
    api.post(`/finance/expense-claims/${claimId}/pay`),
  getExpenseClaimsSummary: () => api.get('/finance/expense-claims/summary'),
  getMyExpenseClaims: () => api.get('/finance/expense-claims/employee'),
};