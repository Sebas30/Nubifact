import { useState, useEffect } from 'react'
import api from '../services/api'
import { toast } from '../components/Toast'

export default function useInvoices() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchInvoices = async () => {
    try {
      const res = await api.get('/api/invoices/')
      setInvoices(res.data)
    } catch {
      toast.error('Error', 'No se pudieron cargar las facturas')
    } finally {
      setLoading(false)
    }
  }

  const createInvoice = async (data) => {
    const res = await api.post('/api/invoices/', data)
    return res.data
  }

  const createDraft = async (data) => {
    const res = await api.post('/api/invoices/draft', data)
    return res.data
  }

  const updateDraft = async (id, data) => {
    const res = await api.put(`/api/invoices/draft/${id}`, data)
    return res.data
  }

  const getNumberingRanges = async () => {
    const res = await api.get('/api/invoices/numbering-ranges')
    return res.data?.data?.data || []
  }

  const getMunicipalities = async (name = '') => {
    const res = await api.get(`/api/invoices/municipalities?name=${name}`)
    return res.data?.data?.data || []
  }

  useEffect(() => { fetchInvoices() }, [])

  return {
    invoices,
    loading,
    refetch: fetchInvoices,
    createInvoice,
    createDraft,
    updateDraft,
    getNumberingRanges,
    getMunicipalities
  }
}