const BASE_URL = 'https://xbll7p88-5000.inc1.devtunnels.ms';

export interface LoginCredentials {
  Admin: string;
  Password: string;
}

export interface ComplaintMetrics {
  total_complaints: number;
  rectified_complaints: number;
  unseen_complaints: number;
}

export interface Complaint {
  Serial: number;
  StudentID: string;
  Category: string;
  Topic: string;
  Description: string;
  created_at: string;
  seen_admin: boolean;
  rectified_admin: boolean;
}

export interface ComplaintsResponse {
  complaints: Complaint[];
}

class ApiService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${BASE_URL}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // Important for session cookies
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async login(credentials: LoginCredentials): Promise<{ message: string }> {
    return this.request('/admin-login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async logout(): Promise<{ message: string }> {
    return this.request('/admin-logout', {
      method: 'POST',
    });
  }

  async getComplaintMetrics(): Promise<ComplaintMetrics> {
    return this.request('/complaint-metrics');
  }

  async getAllComplaints(): Promise<ComplaintsResponse> {
    return this.request('/all-complaints');
  }

  async markComplaintAsSeen(serial: number): Promise<{ message: string }> {
    return this.request(`/mark-as-seen/${serial}`, {
      method: 'PUT',
    });
  }
}

export const apiService = new ApiService();