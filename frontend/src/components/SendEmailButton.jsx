import { useState } from 'react'
import { Mail } from 'lucide-react'
import api from '../services/api'
import { toast } from './Toast'

/**
 * Botón reutilizable para enviar correo de cualquier documento via Factus.
 *
 * Props:
 * - documentId: ID interno del documento (ej: invoice.id)
 * - documentNumber: número DIAN del documento (ej: invoice.factus_number)
 * - endpoint: ruta del backend sin el ID (ej: '/api/invoices/send-email')
 * - disabled: deshabilitar el botón externamente
 * - variant: 'icon' (solo ícono, para tablas) | 'button' (con texto, para modales)
 * - onSuccess: callback opcional al enviar exitosamente
 */
export default function SendEmailButton({
    documentId,
    documentNumber,
    endpoint,
    disabled = false,
    variant = 'icon',
    onSuccess
}) {
    const [sending, setSending] = useState(false)

    const handleSend = async () => {
        if (!documentNumber) {
            return toast.error('Error', 'Este documento no tiene número DIAN asignado')
        }

        const confirmed = await toast.confirm(
            '¿Enviar por correo?',
            'Se enviará la factura al correo del cliente registrado en la DIAN',
            {
                confirmLabel: 'Enviar',
                confirmColor: '#0B1E3F',
                confirmColorHover: '#13315C',
                cancelLabel: 'Cancelar',
                iconBg: '#EFF6FF',
                iconColor: '#00D4FF'
            }
        )
        if (!confirmed) return

        setSending(true)
        try {
            await api.post(`${endpoint}/${documentId}`)
            toast.success('Correo enviado', 'La factura fue enviada correctamente al cliente')
            if (onSuccess) onSuccess()
        } catch (err) {
            toast.error('Error', err.response?.data?.detail || 'No se pudo enviar el correo')
        } finally {
            setSending(false)
        }
    }

    if (variant === 'button') {
        return (
            <button
                onClick={handleSend}
                disabled={sending || disabled}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{
                    background: sending || disabled ? '#F1F5F9' : '#FFFFFF',
                    color: sending || disabled ? '#94A3B8' : '#64748B',
                    border: '1px solid #E2E8F0',
                    cursor: sending || disabled ? 'not-allowed' : 'pointer'
                }}
                onMouseEnter={e => {
                    if (!sending && !disabled) {
                        e.currentTarget.style.background = '#EFF6FF'
                        e.currentTarget.style.borderColor = '#00D4FF'
                        e.currentTarget.style.color = '#0B1E3F'
                    }
                }}
                onMouseLeave={e => {
                    if (!sending && !disabled) {
                        e.currentTarget.style.background = '#FFFFFF'
                        e.currentTarget.style.borderColor = '#E2E8F0'
                        e.currentTarget.style.color = '#64748B'
                    }
                }}
            >
                <Mail size={13} />
                {sending ? 'Enviando...' : 'Enviar por correo'}
            </button>
        )
    }

    // variant === 'icon' — para usar en tablas
    return (
        <button
            onClick={handleSend}
            disabled={sending || disabled}
            title="Enviar por correo"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
            style={{
                background: 'transparent',
                border: '1px solid #E2E8F0',
                cursor: sending || disabled ? 'not-allowed' : 'pointer',
                color: '#94A3B8'
            }}
            onMouseEnter={e => {
                if (!sending && !disabled) {
                    e.currentTarget.style.background = '#EFF6FF'
                    e.currentTarget.style.borderColor = '#00D4FF'
                    e.currentTarget.style.color = '#0B1E3F'
                }
            }}
            onMouseLeave={e => {
                if (!sending && !disabled) {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.borderColor = '#E2E8F0'
                    e.currentTarget.style.color = '#94A3B8'
                }
            }}
        >
            {sending
                ? <span style={{ fontSize: '9px', color: '#94A3B8' }}>...</span>
                : <Mail size={13} />
            }
        </button>
    )
}