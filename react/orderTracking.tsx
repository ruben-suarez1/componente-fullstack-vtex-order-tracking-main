import React, { useMemo, useState } from 'react'
import { useCssHandles } from 'vtex.css-handles'
import { Spinner } from 'vtex.styleguide'

/**
 * Datos de contacto mostrados en estados de error
 */
const ASYLUM_WHATSAPP = '3215282745'
const ASYLUM_PHONE = '6046073693'

/**
 * Tracking normalizado proveniente únicamente de VTEX OMS
 */
type TrackingInfo = {
  trackingNumber: string
  trackingUrl?: string | null
}

/**
 * Resultado por orden retornado por el backend VTEX
 * status puede ser cualquiera (handling, invoiced, shipped, etc.)
 */
type VtexOrderResult = {
  orderId: string
  status?: string | null
  trackings: Array<{ trackingNumber: string; trackingUrl?: string | null }>
}

/**
 * Estados de UI para controlar render
 */
type UiState = 'idle' | 'loading' | 'success' | 'processing' | 'error'

/**
 * CSS Handles usados por el componente
 */
const CSS_HANDLES = [
  'page',
  'card',
  'header',
  'headerIcon',
  'headerTitle',
  'divider',

  'body',
  'description',
  'field',
  'label',
  'input',
  'primaryButton',

  'hint',
  'hintIcon',
  'hintText',

  'loading',
  'loadingRow',
  'loadingSpinner',
  'loadingTitle',
  'loadingList',
  'loadingItem',

  'success',
  'subTitle',
  'shipmentsTitle',
  'shipments',
  'shipmentCard',
  'shipmentHeader',
  'shipmentIcon',
  'shipmentGuide',
  'shipmentAction',
  'shipmentLink',
  'shipmentChevron',

  'error',
  'errorText',
  'contactBox',
  'contactRow',
  'contactIcon',
  'contactValue',

  'processing',
] as const

/**
 * Consulta al backend VTEX (/ _v / order-tracking)
 * Encapsula el fetch y normaliza la respuesta
 */
const fetchVtexTracking = async (baseOrderId: string) => {
  try {
    const resp = await fetch(
      `/_v/order-tracking?referencia=${encodeURIComponent(baseOrderId)}`,
      { method: 'GET' }
    )

    if (!resp.ok) {
      return { orders: [] as VtexOrderResult[], vtexTrackings: [] as TrackingInfo[] }
    }

    const json = await resp.json()

    return {
      orders: (json.orders ?? []) as VtexOrderResult[],
      vtexTrackings: (json.vtexTrackings ?? []) as TrackingInfo[],
    }
  } catch {
    return { orders: [], vtexTrackings: [] }
  }
}

export default function OrderTracking() {
  const handles = useCssHandles(CSS_HANDLES)

  /**
   * Estados base del componente
   */
  const [orderInput, setOrderInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [trackings, setTrackings] = useState<TrackingInfo[]>([])

  /**
   * Estado de UI derivado (no se guarda explícitamente)
   */
  const uiState: UiState = useMemo(() => {
    if (loading) return 'loading'
    if (errorMessage) return 'error'
    if (trackings.length > 0) return 'success'
    if (infoMessage) return 'processing'
    return 'idle'
  }, [loading, errorMessage, trackings.length, infoMessage])

  /**
   * Normaliza el input del usuario y obtiene el baseOrderId
   * Soporta IDs con o sin sufijo (-01)
   */
  const normalizeBaseOrderId = (input: string): string | null => {
    const clean = input.trim()

    const withSuffix = clean.match(/(\d+)\s*-\s*\d{1,2}\b/)
    if (withSuffix) return withSuffix[1]

    const numbers = clean.match(/\d+/g)
    if (!numbers) return null

    return numbers.reduce((a, b) => (b.length > a.length ? b : a))
  }

  /**
   * Acción principal: consultar pedido
   */
  const handleConsultar = async () => {
    setErrorMessage(null)
    setInfoMessage(null)
    setTrackings([])

    const baseOrderId = normalizeBaseOrderId(orderInput)
    if (!baseOrderId) {
      setErrorMessage('Número de pedido inválido. Ej: 1579410989029 o 1579410989029-01')
      return
    }

    setLoading(true)

    const { orders, vtexTrackings } = await fetchVtexTracking(baseOrderId)

    setLoading(false)

    /**
     * No se encontró nada en OMS
     */
    if (orders.length === 0) {
      setErrorMessage(
        'No logramos encontrar información con el número ingresado. Comunícate con uno de nuestros agentes:'
      )
      return
    }

    /**
     * Hay órdenes pero aún no hay guías
     */
    if (vtexTrackings.length === 0) {
      setInfoMessage(
        '⏱️ Pedido en proceso\n\nTu pedido fue recibido pero aún no cuenta con guía de envío.\nVuelve a intentarlo más tarde.'
      )
      return
    }

    /**
     * Éxito: guías encontradas
     */
    setTrackings(vtexTrackings)
    setInfoMessage(`✅ Pedido encontrado\nPedido #${baseOrderId}`)
  }

  /**
   * Header dinámico según estado
   */
  const renderHeader = () => {
    const icon =
      uiState === 'success' ? '✅' : uiState === 'error' ? '❌' : uiState === 'processing' ? '⏱️' : '📦'

    const title =
      uiState === 'loading'
        ? 'Estamos consultando tu pedido...'
        : uiState === 'success'
        ? 'Pedido encontrado'
        : uiState === 'processing'
        ? 'Pedido en proceso'
        : uiState === 'error'
        ? 'No encontramos tu pedido'
        : 'Consulta el estado de tu pedido'

    return (
      <div className={handles.header}>
        <div className={handles.headerIcon}>
          {uiState === 'loading' ? <Spinner size={28} /> : icon}
        </div>
        <h2 className={handles.headerTitle}>{title}</h2>
      </div>
    )
  }

  return (
    <div className={handles.page}>
      <section className={handles.card}>
        {renderHeader()}

        <div className={handles.divider} />

        {/* ===== FORM ===== */}
        <div className={handles.body}>
          <p className={handles.description}>
            Ingresa tu número de pedido para conocer el estado de tu envío.
          </p>

          <div className={handles.field}>
            <label className={handles.label}>Número de Orden</label>
            <input
              className={handles.input}
              type="text"
              placeholder="Ej: 1579410989029 o 1579410989029-01"
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value)}
            />
          </div>

          <button className={handles.primaryButton} onClick={handleConsultar} disabled={loading}>
            {loading ? 'Consultando...' : 'Consultar pedido'}
          </button>

          <div className={handles.hint}>
            <span className={handles.hintIcon}>🔒️</span>
            <span className={handles.hintText}>Tu pedido puede dividirse en varios envíos.</span>
          </div>
        </div>

        {/* ===== SUCCESS ===== */}
        {uiState === 'success' && (
          <div className={handles.success}>
            <div className={handles.divider} />
            <pre className={handles.subTitle}>{infoMessage}</pre>

            <div className={handles.shipmentsTitle}>🚚 Envíos asociados:</div>

            <div className={handles.shipments}>
              {trackings.map((t, idx) => (
                <div key={`${t.trackingNumber}-${idx}`} className={handles.shipmentCard}>
                  <div className={handles.shipmentHeader}>
                    <span className={handles.shipmentIcon}>📦</span>
                    <span className={handles.shipmentGuide}>Guía: {t.trackingNumber}</span>
                  </div>

                  {t.trackingUrl && (
                    <div className={handles.shipmentAction}>
                      <a
                        className={handles.shipmentLink}
                        href={t.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver seguimiento
                      </a>
                      <span className={handles.shipmentChevron}>›</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== PROCESSING ===== */}
        {uiState === 'processing' && (
          <div className={handles.processing}>
            <div className={handles.divider} />
            <pre className={handles.subTitle}>{infoMessage}</pre>
          </div>
        )}

        {/* ===== ERROR ===== */}
        {uiState === 'error' && (
          <div className={handles.error}>
            <div className={handles.divider} />
            <p className={handles.errorText}>{errorMessage}</p>

            <div className={handles.contactBox}>
              <div className={handles.contactRow}>
                <span className={handles.contactIcon}>📞</span>
                <span className={handles.contactValue}>{ASYLUM_PHONE}</span>
              </div>

              <div className={handles.contactRow}>
                <span className={handles.contactIcon}>💬</span>
                <a
                  className={handles.contactValue}
                  href={`https://wa.me/57${ASYLUM_WHATSAPP}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp Asylum
                </a>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
