const API_BASE = "http://localhost:8001";

const apiService = {
  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        ...options,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error("API Error:", error);
      throw error;
    }
  },

  //deliveries
  getDeliveries: () => apiService.request("/deliveries/"),
  createDelivery: (data) => apiService.request("/deliveries/", { method: "POST", body: JSON.stringify(data) }),
  updateDelivery: (id, data) => apiService.request(`/deliveries/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDelivery: (id) => apiService.request(`/deliveries/${id}`, { method: "DELETE" }),

  // Staff
getStaff: () => apiService.request("/staff/"),

createStaff: (data) =>
  apiService.request("/staff/", {
    method: "POST",
    body: JSON.stringify(data)
  }),

updateStaff: (id, data) =>
  apiService.request(`/staff/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  }),

deleteStaff: (id) =>
  apiService.request(`/staff/${id}`, {
    method: "DELETE"
  }),

  //customers
  getCustomers: () => apiService.request("/customers/"),
  createCustomer: (data) => apiService.request("/customers/", { method: "POST", body: JSON.stringify(data) }),

  //quotations
  getQuotations: () => apiService.request("/quotations/"),
  createQuotation: (data) => apiService.request("/quotations/", { method: "POST", body: JSON.stringify(data) }),

  
  // assignments
  getAssignments: () =>
    apiService.request("/assignments/"),

  createAssignment: (data) =>
    apiService.request("/assignments/", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  updateAssignment: (assignmentId, data) =>
    apiService.request(`/assignments/${assignmentId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    }),


  // Dashboard & the Analytics
  getDashboardSummary: () => apiService.request("/dashboard/summary"),
  getDeliveryStatusReport: () => apiService.request("/dashboard/delivery-status"),
  getPaymentReport: () => apiService.request("/dashboard/payment-report"),
  getPayments: () => apiService.request("/payments/"),
  // Payment Management

  createPayment: (paymentData) =>
    apiService.request("/payments/", {
      method: "POST",
      body: JSON.stringify(paymentData)
    }),

  updatePayment: (paymentId, paymentData) =>
    apiService.request(`/payments/${paymentId}`, {
      method: "PUT",
      body: JSON.stringify(paymentData)
    }),
  getAnalyticsReport: (period = "all", staffId = "all") => apiService.request( `/dashboard/analytics?period=${encodeURIComponent(period)}&staff_id=${encodeURIComponent(staffId)}` ),
};