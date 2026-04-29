import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext'
import { CatalogsProvider } from './context/CatalogsContext'

// Auth
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

// Dashboard & general
import Dashboard from './pages/Dashboard'
import Clients from './pages/Clients'
import Inventory from './pages/Inventory'
import Profile from './pages/Profile'
import Payments from './pages/Payments'
import Subscription from './pages/Subscription'
import Users from './pages/Users'

// Invoices
import Invoices from './pages/invoices/Invoices'
import NewInvoice from './pages/invoices/NewInvoice'
import EditInvoice from './pages/invoices/EditInvoice'
import InvoiceDetail from './pages/invoices/InvoiceDetail'

// Credit notes
import CreditNotes from './pages/credit-notes/CreditNotes'
import NewCreditNote from './pages/credit-notes/NewCreditNote'
import EditCreditNote from './pages/credit-notes/EditCreditNote'

// Support documents
import SupportDocuments from './pages/support-documents/SupportDocuments'
import NewSupportDocument from './pages/support-documents/NewSupportDocument'
import EditSupportDocument from './pages/support-documents/EditSupportDocument'

// Adjustment notes
import AdjustmentNotes from './pages/adjustment-notes/AdjustmentNotes'
import NewAdjustmentNote from './pages/adjustment-notes/NewAdjustmentNote'
import EditAdjustmentNote from './pages/adjustment-notes/EditAdjustmentNote'

// Admin
import AdminLogin from './pages/admin/AdminLogin'
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCompanies from './pages/admin/AdminCompanies'
import AdminCompanyDetail from './pages/admin/AdminCompanyDetail'

// Components
import ToastContainer from './components/Toast'

const PrivateRoute = ({ children }) => {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" />
}

const AdminPrivateRoute = ({ children }) => {
  const { admin, loading } = useAdminAuth()
  if (loading) return null
  return admin ? children : <Navigate to="/admin/login" />
}

// Protege rutas según el rol del usuario
const RoleRoute = ({ children, roles }) => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  const userRole = user.role || 'vendedor'
  if (!roles.includes(userRole)) return <Navigate to="/dashboard" />
  return children
}

export default function App() {
  return (
    <AdminAuthProvider>
      <AuthProvider>
        <CatalogsProvider>
          <BrowserRouter>
            <ToastContainer />
            <Routes>
              {/* Rutas públicas */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Rutas admin */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={
                <AdminPrivateRoute>
                  <AdminLayout />
                </AdminPrivateRoute>
              }>
                <Route index element={<AdminDashboard />} />
                <Route path="companies" element={<AdminCompanies />} />
                <Route path="companies/:id" element={<AdminCompanyDetail />} />
              </Route>

              {/* Rutas dashboard empresa */}
              <Route path="/dashboard" element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }>
                {/* Todos los roles */}
                <Route path="clients" element={<Clients />} />
                <Route path="invoices" element={<Invoices />} />
                <Route path="invoices/new" element={<NewInvoice />} />
                <Route path="invoices/:id" element={<InvoiceDetail />} />
                <Route path="invoices/edit/:id" element={<EditInvoice />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="profile" element={<Profile />} />

                {/* Admin y Contador */}
                <Route path="payments" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <Payments />
                  </RoleRoute>
                } />
                <Route path="credit-notes" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <CreditNotes />
                  </RoleRoute>
                } />
                <Route path="credit-notes/new/:invoiceId" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <NewCreditNote />
                  </RoleRoute>
                } />
                <Route path="credit-notes/edit/:id" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <EditCreditNote />
                  </RoleRoute>
                } />
                <Route path="support-documents" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <SupportDocuments />
                  </RoleRoute>
                } />
                <Route path="support-documents/new" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <NewSupportDocument />
                  </RoleRoute>
                } />
                <Route path="support-documents/edit/:id" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <EditSupportDocument />
                  </RoleRoute>
                } />
                <Route path="adjustment-notes" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <AdjustmentNotes />
                  </RoleRoute>
                } />
                <Route path="adjustment-notes/new/:supportDocumentId" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <NewAdjustmentNote />
                  </RoleRoute>
                } />
                <Route path="adjustment-notes/edit/:id" element={
                  <RoleRoute roles={['admin', 'contador']}>
                    <EditAdjustmentNote />
                  </RoleRoute>
                } />

                {/* Solo Admin */}
                <Route path="subscription" element={
                  <RoleRoute roles={['admin']}>
                    <Subscription />
                  </RoleRoute>
                } />
                <Route path="users" element={
                  <RoleRoute roles={['admin']}>
                    <Users />
                  </RoleRoute>
                } />
              </Route>

              <Route path="*" element={<Navigate to="/login" />} />
            </Routes>
          </BrowserRouter>
        </CatalogsProvider>
      </AuthProvider>
    </AdminAuthProvider>
  )
}