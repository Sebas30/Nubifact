import { useState, useEffect } from 'react'
import api from '../services/api'
import { toast } from '../components/Toast'

export default function useClients() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchClients = async () => {
    try {
      const res = await api.get('/api/clients/')
      setClients(res.data)
    } catch {
      toast.error('Error', 'No se pudieron cargar los clientes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchClients() }, [])

  return { clients, loading, refetch: fetchClients }
}