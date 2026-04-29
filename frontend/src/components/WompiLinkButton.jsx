import { formatCOP } from '../utils/formatters'
import { useState, useEffect } from 'react'
import { Link, Copy, Check, AlertCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { toast } from './Toast'

/**
 * Componente reutilizable para generar link de pago Wompi.
 *
 * Props:
 * - invoiceId: ID interno de la factura
 * - disabled: deshabilitar el botón
 * - variant: 'icon' | 'button'
 * - onGenerated: callback opcional con el link generado
 */
export default function WompiLinkButton({
  invoiceId,
  disabled = false,
  variant = 'button',
  onGenerated
}) {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [link, setLink] = useState(null)
  const [pendingAmount, setPendingAmount] = useState(null)
  const [wompiStatus, setWompiStatus] = useState(null)
  const [checkingStatus, setCheckingStatus] = useState(true)

  useEffect(() => {
    api.get('/api/payments/wompi/status')
      .then(res => setWompiStatus(res.data))
      .catch(() => setWompiStatus({ configured: false, enabled: false }))
      .finally(() => setCheckingStatus(false))
  }, [])

  const handleGenerate = async () => {
    if (!wompiStatus?.configured) {
      toast.error('Wompi no configurado', 'Ve a Perfil → Pasarelas de pago para configurar tus llaves')
      return
    }
    if (!wompiStatus?.enabled) {
      toast.error('Wompi deshabilitado', 'Activa la pasarela Wompi desde Perfil → Pasarelas de pago')
      return
    }

    setLoading(true)
    try {
      const res = await api.post(`/api/payments/wompi/link/${invoiceId}`)
      const { link: generatedLink, pending } = res.data

      setLink(generatedLink)
      setPendingAmount(pending)

      await navigator.clipboard.writeText(generatedLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)

      toast.success(
        'Link generado y copiado',
        `Link de pago por ${formatCOP(pending)} copiado al portapapeles`
      )

      if (onGenerated) onGenerated(generatedLink)
    } catch (err) {
      toast.error('Error', err.response?.data?.detail || 'No se pudo generar el link de pago')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!link) return
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
    toast.success('Copiado', 'Link copiado al portapapeles')
  }

  // ── VARIANT ICON ──────────────────────────────────────────────────────────
  if (variant === 'icon') {
    const notConfigured = !checkingStatus && (!wompiStatus?.configured || !wompiStatus?.enabled)

    return (
      <button
        onClick={handleGenerate}
        disabled={loading || disabled || checkingStatus}
        title={
          notConfigured
            ? 'Wompi no configurado — ir a Perfil'
            : 'Generar link de pago Wompi'
        }
        className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
        style={{
          background: notConfigured ? '#FEF9EC' : 'transparent',
          border: `1px solid ${notConfigured ? '#FDE68A' : '#E2E8F0'}`,
          cursor: loading || disabled || checkingStatus ? 'not-allowed' : 'pointer',
          color: notConfigured ? '#B45309' : '#94A3B8'
        }}
        onMouseEnter={e => {
          if (!loading && !disabled && !checkingStatus) {
            if (notConfigured) {
              e.currentTarget.style.background = '#FEF3C7'
              e.currentTarget.style.borderColor = '#F59E0B'
            } else {
              e.currentTarget.style.background = '#F5F3FF'
              e.currentTarget.style.borderColor = '#DDD6FE'
              e.currentTarget.style.color = '#7C3AED'
            }
          }
        }}
        onMouseLeave={e => {
          if (!loading && !disabled && !checkingStatus) {
            e.currentTarget.style.background = notConfigured ? '#FEF9EC' : 'transparent'
            e.currentTarget.style.borderColor = notConfigured ? '#FDE68A' : '#E2E8F0'
            e.currentTarget.style.color = notConfigured ? '#B45309' : '#94A3B8'
          }
        }}
      >
        {loading
          ? <span style={{ fontSize: '9px', color: '#94A3B8' }}>...</span>
          : notConfigured
            ? <AlertCircle size={13} />
            : copied
              ? <Check size={13} />
              : <Link size={13} />
        }
      </button>
    )
  }

  // ── VARIANT BUTTON ────────────────────────────────────────────────────────
  if (checkingStatus) {
    return (
      <div className="w-full py-3 rounded-xl flex items-center justify-center"
        style={{ background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
        <p className="text-xs" style={{ color: '#94A3B8' }}>Verificando configuración...</p>
      </div>
    )
  }

  if (!wompiStatus?.configured || !wompiStatus?.enabled) {
    return (
      <div className="w-full rounded-xl p-3 flex items-start gap-3"
        style={{ background: '#FEF9EC', border: '1px solid #FDE68A' }}>
        <AlertCircle size={15} style={{ color: '#B45309', flexShrink: 0, marginTop: '1px' }} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold mb-0.5" style={{ color: '#B45309' }}>
            {!wompiStatus?.configured ? 'Wompi no configurado' : 'Wompi deshabilitado'}
          </p>
          <p className="text-xs" style={{ color: '#92400E' }}>
            {!wompiStatus?.configured
              ? 'Configura tus llaves de Wompi para generar links de pago'
              : 'Activa la pasarela Wompi para generar links de pago'}
          </p>
          <button
            onClick={() => navigate('/dashboard/profile')}
            className="text-xs font-semibold mt-1.5 transition-all"
            style={{ color: '#B45309', background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
          >
            Ir a Perfil → Pasarelas de pago
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      {!link ? (
        <button
          onClick={handleGenerate}
          disabled={loading || disabled}
          className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
          style={{
            background: loading || disabled ? '#F1F5F9' : '#7C3AED',
            color: loading || disabled ? '#94A3B8' : '#FFFFFF',
            border: 'none',
            cursor: loading || disabled ? 'not-allowed' : 'pointer'
          }}
          onMouseEnter={e => { if (!loading && !disabled) e.currentTarget.style.background = '#6D28D9' }}
          onMouseLeave={e => { if (!loading && !disabled) e.currentTarget.style.background = '#7C3AED' }}
        >
          <Link size={15} />
          {loading ? 'Generando link...' : 'Generar link de pago Wompi'}
        </button>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-3 rounded-xl"
            style={{ background: '#F5F3FF', border: '1px solid #DDD6FE' }}>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold mb-1" style={{ color: '#7C3AED' }}>
                Link generado — {formatCOP(pendingAmount)}
              </p>
              <p className="text-xs truncate" style={{ color: '#64748B' }}>
                {link}
              </p>
            </div>
            <button
              onClick={handleCopy}
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all"
              style={{
                background: copied ? '#7C3AED' : '#FFFFFF',
                border: '1px solid #DDD6FE',
                cursor: 'pointer',
                color: copied ? '#FFFFFF' : '#7C3AED'
              }}
              title="Copiar link"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
          </div>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-2 rounded-xl text-xs font-semibold transition-all"
            style={{ background: '#F8FAFC', color: '#64748B', border: '1px solid #E2E8F0', cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background = '#F1F5F9'}
            onMouseLeave={e => e.currentTarget.style.background = '#F8FAFC'}
          >
            Regenerar link
          </button>
        </div>
      )}
    </div>
  )
}