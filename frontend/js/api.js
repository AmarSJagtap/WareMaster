// API Client — handles all HTTP calls to the C# backend
const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? `${window.location.protocol}//${window.location.hostname}:5000/api`
  : `${window.location.origin}/api`;

const Api = {
  _token: null,

  setToken(token) {
    this._token = token;
    localStorage.setItem('warepro_token', token);
  },

  getToken() {
    if (!this._token) this._token = localStorage.getItem('warepro_token');
    return this._token;
  },

  clearToken() {
    this._token = null;
    localStorage.removeItem('warepro_token');
    localStorage.removeItem('warepro_session');
  },

  _headers() {
    const h = { 'Content-Type': 'application/json' };
    const t = this.getToken();
    if (t) h['Authorization'] = `Bearer ${t}`;
    return h;
  },

  async _fetch(url, options = {}) {
    options.headers = this._headers();
    const res = await fetch(`${API_BASE}${url}`, options);
    if (res.status === 401) {
      this.clearToken();
      location.reload();
      throw new Error('Session expired');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    if (res.status === 204) return null;
    return res.json();
  },

  get(url) { return this._fetch(url); },
  post(url, data) { return this._fetch(url, { method: 'POST', body: JSON.stringify(data) }); },
  put(url, data) { return this._fetch(url, { method: 'PUT', body: data ? JSON.stringify(data) : undefined }); },
  delete(url) { return this._fetch(url, { method: 'DELETE' }); },

  // Auth
  login(username, password, portal) {
    return this._fetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, portal })
    });
  },
  getCurrentSession() { return this.get('/auth/me'); },

  // Dashboard
  getDashboard() { return this.get('/dashboard'); },

  // Inward
  getInwards(search, supplier) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (supplier) params.set('supplier', supplier);
    return this.get(`/inward?${params}`);
  },
  getInward(grnNo) { return this.get(`/inward/${encodeURIComponent(grnNo)}`); },
  createInward(data) { return this.post('/inward', data); },
  deleteInward(grnNo) { return this.delete(`/inward/${encodeURIComponent(grnNo)}`); },
  getNextGrn() { return this.get('/inward/next-grn'); },

  // Outward
  getChallans(search) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    return this.get(`/outward/challans?${params}`);
  },
  getChallan(dcNo) { return this.get(`/outward/challans/${encodeURIComponent(dcNo)}`); },
  createDispatch(data) { return this.post('/outward', data); },
  deleteChallan(dcNo) { return this.delete(`/outward/challans/${encodeURIComponent(dcNo)}`); },
  updateChallanStatus(dcNo, status) { return this.put(`/outward/challans/${encodeURIComponent(dcNo)}/status`, { status }); },
  getNextDc() { return this.get('/outward/next-dc'); },
  getFifoInfo(partCode) { return this.get(`/outward/fifo/${encodeURIComponent(partCode)}`); },

  // Stock
  getStock(search, supplier, location) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (supplier) params.set('supplier', supplier);
    if (location) params.set('location', location);
    return this.get(`/stock?${params}`);
  },
  getLocations(warehouse) {
    return this.get(`/stock/locations?warehouse=${encodeURIComponent(warehouse || 'Chicago-IL-01')}`);
  },
  transferStock(data) { return this.post('/stock/transfer', data); },
  getTransferHistory() { return this.get('/stock/transfers'); },

  // Billing
  getBillingInvoices(status) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    return this.get(`/billing?${params}`);
  },
  getBillingInvoice(no) { return this.get(`/billing/${encodeURIComponent(no)}`); },
  createBillingInvoice(data) { return this.post('/billing', data); },
  markPaid(no) { return this.put(`/billing/${encodeURIComponent(no)}/mark-paid`); },
  getRateCard() { return this.get('/billing/rate-card'); },

  // Reports
  getStockStatement() { return this.get('/reports/stock-statement'); },
  getAgingReport() { return this.get('/reports/aging'); },
  getMovementReport(from, to) {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return this.get(`/reports/movement?${params}`);
  },
  getBillingSummary() { return this.get('/reports/billing-summary'); },

  // Masters
  getPartsMaster() { return this.get('/masters/parts'); },
  getProductsMaster() { return this.get('/masters/products'); },
  createProduct(data) { return this.post('/masters/products', data); },
  updateProduct(id, data) { return this.put(`/masters/products/${id}`, data); },
  deleteProduct(id) { return this.delete(`/masters/products/${id}`); },
  getSuppliersMaster() { return this.get('/masters/suppliers'); },
  createSupplier(data) { return this.post('/masters/suppliers', data); },
  updateSupplier(id, data) { return this.put(`/masters/suppliers/${id}`, data); },
  deleteSupplier(id) { return this.delete(`/masters/suppliers/${id}`); },
  getCustomersMaster() { return this.get('/masters/customers'); },
  createCustomer(data) { return this.post('/masters/customers', data); },
  updateCustomer(id, data) { return this.put(`/masters/customers/${id}`, data); },
  deleteCustomer(id) { return this.delete(`/masters/customers/${id}`); },
  getLocationsMaster() { return this.get('/masters/locations'); },
  createLocation(data) { return this.post('/masters/locations', data); },
  updateLocation(id, data) { return this.put(`/masters/locations/${id}`, data); },
  deleteLocation(id) { return this.delete(`/masters/locations/${id}`); },
  getCategoriesMaster() { return this.get('/masters/categories'); },
  createCategory(data) { return this.post('/masters/categories', data); },
  updateCategory(id, data) { return this.put(`/masters/categories/${id}`, data); },
  deleteCategory(id) { return this.delete(`/masters/categories/${id}`); },
  getCarriersMaster() { return this.get('/masters/carriers'); },
  createCarrier(data) { return this.post('/masters/carriers', data); },
  updateCarrier(id, data) { return this.put(`/masters/carriers/${id}`, data); },
  deleteCarrier(id) { return this.delete(`/masters/carriers/${id}`); },
  getWarehousesMaster() { return this.get('/masters/warehouses'); },
  createWarehouse(data) { return this.post('/masters/warehouses', data); },
  updateWarehouse(id, data) { return this.put(`/masters/warehouses/${id}`, data); },
  deleteWarehouse(id) { return this.delete(`/masters/warehouses/${id}`); },
  getPackTypesMaster() { return this.get('/masters/packtypes'); },
  createPackType(data) { return this.post('/masters/packtypes', data); },
  updatePackType(id, data) { return this.put(`/masters/packtypes/${id}`, data); },
  deletePackType(id) { return this.delete(`/masters/packtypes/${id}`); },
  getUnitsMaster() { return this.get('/masters/units'); },
  createUnit(data) { return this.post('/masters/units', data); },
  updateUnit(id, data) { return this.put(`/masters/units/${id}`, data); },
  deleteUnit(id) { return this.delete(`/masters/units/${id}`); },

  // Audit
  getAuditLogs(search, page, pageSize) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (page) params.set('page', page);
    if (pageSize) params.set('pageSize', pageSize);
    return this.get(`/audit?${params}`);
  },

  // User management
  getUsers() { return this.get('/users'); },
  getUserScreens() { return this.get('/users/screens'); },
  createUser(data) { return this.post('/users', data); },
  updateUser(id, data) { return this.put(`/users/${id}`, data); },
  deleteUser(id) { return this.delete(`/users/${id}`); },
  resetUserPassword(id, newPassword) { return this.put(`/users/${id}/reset-password`, { newPassword }); },
};
