import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'
import { PAYMENT_METHOD_OPTIONS, TAX_RATES, LEGAL_ORGANIZATIONS } from '../constants'

const CatalogsContext = createContext()

export function CatalogsProvider({ children }) {
  const [catalogs, setCatalogs] = useState({
    paymentMethods: PAYMENT_METHOD_OPTIONS.map(m => ({ value: m.code, label: m.label })),
    taxRates: TAX_RATES,
    legalOrganizations: LEGAL_ORGANIZATIONS,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Attempt to fetch from backend
    api.get('/api/catalogs')
      .then(res => {
        // Assume backend returns { payment_methods, tax_rates, legal_organizations }
        const updated = { ...catalogs }
        
        if (res.data.payment_methods && Array.isArray(res.data.payment_methods)) {
          updated.paymentMethods = res.data.payment_methods.map(m => ({ value: m.code, label: m.label || m.name }))
        }
        
        if (res.data.tax_rates && Array.isArray(res.data.tax_rates)) {
          updated.taxRates = res.data.tax_rates.map(t => ({ value: t.value, label: t.label || t.name }))
        }
        
        if (res.data.legal_organizations && Array.isArray(res.data.legal_organizations)) {
          updated.legalOrganizations = res.data.legal_organizations.map(l => ({ value: String(l.id || l.value), label: l.name || l.label }))
        }

        setCatalogs(updated)
      })
      .catch(err => {
        console.warn('Could not fetch dynamic catalogs, using fallbacks', err)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  // Create a map for easy lookup
  const paymentMethodsMap = catalogs.paymentMethods.reduce((acc, curr) => {
    acc[curr.value] = curr.label
    return acc
  }, {})

  return (
    <CatalogsContext.Provider value={{ catalogs, paymentMethodsMap, loadingCatalogs: loading }}>
      {children}
    </CatalogsContext.Provider>
  )
}

export function useCatalogs() {
  return useContext(CatalogsContext)
}
