// procurement client
import { api } from '../../api';

export const procurementApi = {
  listSuppliers: () => api.get('/procurement/suppliers'),
  createSupplier: (data: any) => api.post('/procurement/suppliers', data),
  listPurchaseOrders: (status?: string) =>
    api.get('/procurement/purchase-orders', { params: { status } }),
  createPurchaseOrder: (data: any) => api.post('/procurement/purchase-orders', data),
};