import { useState, useEffect } from 'react'
import api from '../services/api'
import { BACKEND } from '../constants'

export default function useCompany() {
  const [company, setCompany] = useState(null)
  const [logoBase64, setLogoBase64] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/profile/me')
      .then(async res => {
        const c = res.data.company
        setCompany(c)
        if (c.logo_url) {
          try {
            const fullUrl = `${BACKEND}${c.logo_url}`
            const response = await fetch(fullUrl)
            const blob = await response.blob()
            const reader = new FileReader()
            reader.onloadend = () => setLogoBase64(reader.result)
            reader.readAsDataURL(blob)
          } catch {
            setLogoBase64(null)
          }
        }
      })
      .catch(() => setCompany(null))
      .finally(() => setLoading(false))
  }, [])

  return { company, logoBase64, loading }
}