
const API_URL = `${(import.meta.env.VITE_API_URL || 'http://localhost:5197').replace(/\/$/, '')}/api`

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('portaria_token')

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.mensagem || data.detail || `A API respondeu com erro HTTP ${response.status}${response.statusText ? ` (${response.statusText})` : ''}.`,
    )
  }

  return data
}

