const API_URL = `${(import.meta.env.VITE_API_URL || 'http://localhost:5197').replace(/\/$/, '')}/api`
const DEFAULT_TIMEOUT_MS = 20000

export async function apiRequest(endpoint, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: externalSignal, headers, ...fetchOptions } = options
  const token = localStorage.getItem('portaria_token')

  const controller = new AbortController()
  let timedOut = false

  const abortFromCaller = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', abortFromCaller, { once: true })
    }
  }

  const timeoutId =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true
          controller.abort()
        }, timeoutMs)
      : null

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(
        data.mensagem ||
          data.detail ||
          `A API respondeu com erro HTTP ${response.status}${response.statusText ? ` (${response.statusText})` : ''}.`,
      )
    }

    return data
  } catch (error) {
    if (timedOut) {
      const timeoutError = new Error(
        'A solicitação demorou mais que o esperado. O servidor pode estar indisponível ou instável no momento. Tente novamente em instantes.',
      )
      timeoutError.name = 'TimeoutError'
      throw timeoutError
    }

    if (error?.name === 'AbortError') {
      throw error
    }

    if (error instanceof TypeError) {
      const networkError = new Error(
        'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.',
      )
      networkError.name = 'NetworkError'
      throw networkError
    }

    throw error
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId)
    if (externalSignal) {
      externalSignal.removeEventListener('abort', abortFromCaller)
    }
  }
}
