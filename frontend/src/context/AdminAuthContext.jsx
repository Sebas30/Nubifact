import { createContext, useContext, useState, useEffect } from 'react'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
    const [admin, setAdmin] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const stored = localStorage.getItem('admin_token')
        const storedAdmin = localStorage.getItem('admin_data')
        if (stored && storedAdmin) {
            setAdmin(JSON.parse(storedAdmin))
        }
        setLoading(false)
    }, [])

    const login = (token, adminData) => {
        localStorage.setItem('admin_token', token)
        localStorage.setItem('admin_data', JSON.stringify(adminData))
        setAdmin(adminData)
    }

    const logout = () => {
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_data')
        setAdmin(null)
    }

    return (
        <AdminAuthContext.Provider value={{ admin, login, logout, loading }}>
            {children}
        </AdminAuthContext.Provider>
    )
}

export const useAdminAuth = () => useContext(AdminAuthContext)