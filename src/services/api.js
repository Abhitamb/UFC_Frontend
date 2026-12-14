
import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

const TOKEN_KEY = 'ufc-auth-token-v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach the existing JWT token to protected API requests.
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem(TOKEN_KEY)

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  error => Promise.reject(error)
)

// Keep backend error messages readable in the UI.
api.interceptors.response.use(
  response => response,
  error => {
    const data = error.response?.data

    const message =
      data?.detail ||
      data?.message ||
      data?.title ||
      (typeof data === 'string' ? data : null) ||
      error.message ||
      'Something went wrong. Please try again.'

    return Promise.reject(new Error(message))
  }
)

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export async function login(username, password) {
  // Login does not need an existing JWT.
  const { data } = await api.post('/auth/login', {
    username: username.trim(),
    password
  })

  if (!data?.accessToken) {
    throw new Error('Login response did not contain an access token.')
  }

  saveToken(data.accessToken)

  return data
}

export async function getCurrentUser(token = getToken()) {
  if (!token) {
    throw new Error('Authentication token not found.')
  }

  const { data } = await api.get('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })

  return data
}

export default api
