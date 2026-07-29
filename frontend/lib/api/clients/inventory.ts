// inventory client
import { api } from '../../api';

export const inventoryApi = {
  listProducts: () => api.get('/inventory/products'),
  createProduct: (data: any) => api.post('/inventory/products', data),
  listWarehouses: () => api.get('/inventory/warehouses'),
  createWarehouse: (data: any) => api.post('/inventory/warehouses', data),
};