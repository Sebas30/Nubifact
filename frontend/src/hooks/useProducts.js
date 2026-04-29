import { useState, useEffect } from 'react'
import api from '../services/api'
import { toast } from '../components/Toast'

export default function useProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchProducts = async () => {
    try {
      const res = await api.get('/api/products/')
      setProducts(res.data)
    } catch {
      toast.error('Error', 'No se pudieron cargar los productos')
    } finally {
      setLoading(false)
    }
  }

  const createProduct = async (data) => {
    const res = await api.post('/api/products/', data)
    return res.data
  }

  const updateProduct = async (id, data) => {
    const res = await api.put(`/api/products/${id}`, data)
    return res.data
  }

  const deleteProduct = async (id) => {
    await api.delete(`/api/products/${id}`)
  }

  const getCategories = async () => {
    const res = await api.get('/api/products/categories')
    return res.data
  }

  useEffect(() => { fetchProducts() }, [])

  return {
    products,
    loading,
    refetch: fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategories
  }
}