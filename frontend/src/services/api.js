import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback
  const detail = error.response?.data?.detail
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }
  const errors = error.response?.data?.errors
  if (Array.isArray(errors) && errors.length > 0) {
    return errors.map((e) => `${e.field ? `${e.field}: ` : ''}${e.message}`).join(' • ')
  }
  return error.message || fallback
}

export default api
