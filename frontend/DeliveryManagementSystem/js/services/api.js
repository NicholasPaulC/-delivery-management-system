const API_BASE = "http://localhost:8000";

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
  updateDeliveryStatus: (id, status) => apiService.request(`/deliveries/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  deleteDelivery: (id) => apiService.request(`/deliveries/${id}`, { method: "DELETE" }),

  //staff
  getStaff: () => apiService.request("/staff/"),
  createStaff: (data) => apiService.request("/staff/", { method: "POST", body: JSON.stringify(data) }),
  deleteStaff: (id) => apiService.request(`/staff/${id}`, { method: "DELETE" }),

  //customers
  getCustomers: () => apiService.request("/customers/"),
  createCustomer: (data) => apiService.request("/customers/", { method: "POST", body: JSON.stringify(data) }),

  //quotations
  getQuotations: () => apiService.request("/quotations/"),
  createQuotation: (data) => apiService.request("/quotations/", { method: "POST", body: JSON.stringify(data) }),

  //assignments
  getAssignments: () => apiService.request("/assignments/"),
  createAssignment: (data) => apiService.request("/assignments/", { method: "POST", body: JSON.stringify(data) }),

  // Dashboard & the Analytics
  getDashboardSummary: () => apiService.request("/dashboard/summary"),
  getDeliveryStatusReport: () => apiService.request("/dashboard/delivery-status"),
  getPaymentReport: () => apiService.request("/dashboard/payment-report")
};