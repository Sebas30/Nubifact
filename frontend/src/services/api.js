import axios from 'axios'
import { BACKEND } from '../constants'

const api = axios.create({
  baseURL: BACKEND,
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    if (err.response?.status === 403) {
      const detail = err.response?.data?.detail || 'Tu cuenta ha sido desactivada.'
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.setItem('auth_error', detail)
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api