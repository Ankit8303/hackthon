export class APIClient {
  private baseURL = "/api"
  private token: string | null = null

  setToken(token: string) {
    this.token = token
    if (typeof window !== "undefined") {
      localStorage.setItem("auth_token", token)
    }
  }

  getToken(): string | null {
    if (this.token) return this.token
    if (typeof window !== "undefined") {
      return localStorage.getItem("auth_token")
    }
    return null
  }

  clearToken() {
    this.token = null
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token")
    }
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const token = this.getToken()
    const headers: HeadersInit = {
      ...options.headers,
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }

    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json"
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || "Request failed")
    }

    return response.json()
  }

  async register(email: string, password: string) {
    return this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })
  }

  async login(email: string, password: string) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })
  }

  async uploadDocument(file: File, isPrivate: boolean) {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("private", String(isPrivate))

    return this.request("/docs", {
      method: "POST",
      body: formData,
    })
  }

  async getDocuments(limit = 10, offset = 0) {
    return this.request(`/docs?limit=${limit}&offset=${offset}`)
  }

  async getDocument(id: number) {
    return this.request(`/docs/${id}`)
  }

  async ask(query: string, k = 5) {
    return this.request("/ask", {
      method: "POST",
      body: JSON.stringify({ query, k }),
    })
  }

  async getIndexStats() {
    return this.request("/index/stats")
  }

  async rebuildIndex() {
    return this.request("/index/rebuild", {
      method: "POST",
    })
  }
}

export const apiClient = new APIClient()
