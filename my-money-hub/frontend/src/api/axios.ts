import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Preview build (claude.ai artifact): no backend, every call is answered by an in-browser mock.
if (import.meta.env.VITE_PREVIEW) {
  const { mockAdapter } = await import('@/preview/mockApi')
  apiClient.defaults.adapter = mockAdapter
}

export default apiClient
