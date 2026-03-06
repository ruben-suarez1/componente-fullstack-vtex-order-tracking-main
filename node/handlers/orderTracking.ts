import type { CustomContext } from '../typings'

// Estructura normalizada de un tracking
interface Tracking {
  trackingNumber: string
  trackingUrl?: string | null
}

// Resultado por orden individual
// status: se retorna SIEMPRE el estado que trae OMS (no importa cuál)
interface VtexOrderResult {
  orderId: string
  status?: string | null
  trackings: Tracking[]
}

// Máximo de sufijos a intentar cuando se recibe una referencia base
// Ej: 12345-01 ... 12345-10
const MAX_ATTEMPTS = 10

export async function orderTracking(ctx: CustomContext, next: () => Promise<void>) {
  // Se espera el parámetro "referencia" en querystring
  const { referencia } = ctx.query as { referencia?: string }

  // Validación temprana del input
  if (!referencia) {
    ctx.status = 400
    ctx.body = { error: 'Missing referencia (baseOrderId)' }
    return
  }

  // Normalizamos la referencia
  const rawRef = referencia.trim()

  // ============================
  // 1) Lectura de credenciales OMS
  // ============================

  // Se leen desde los App Settings (NO desde el frontend)
  const settings = await ctx.clients.apps.getAppSettings(process.env.VTEX_APP_ID ?? '')
  const appKey = String(settings?.omsAppKey ?? '').trim()
  const appToken = String(settings?.omsAppToken ?? '').trim()

  // Si la app no está configurada correctamente,
  // devolvemos respuesta vacía sin romper el flujo del frontend
  if (!appKey || !appToken) {
    ctx.vtex.logger.error({
      message: 'orderTracking: missing OMS appKey/appToken in app settings',
    })

    ctx.status = 200
    ctx.set('content-type', 'application/json')
    ctx.body = {
      orders: [] as VtexOrderResult[],
      vtexTrackings: [] as Tracking[],
    }

    await next()
    return
  }

  // Log informativo (sin exponer secretos)
  ctx.vtex.logger.info({
    message: 'orderTracking:settings',
    hasAppKey: !!appKey,
    hasAppToken: !!appToken,
  })

  // ============================
  // 2) Construcción de orderIds
  // ============================

  // Si ya viene con sufijo (-01, -02, etc), se consulta solo ese
  // Si no, se generan base-01 ... base-10
  const orderIds: string[] = /-\d{1,2}$/.test(rawRef)
    ? [rawRef]
    : Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
        const suffix = String(i + 1).padStart(2, '0')
        return `${rawRef}-${suffix}`
      })

  const orders: VtexOrderResult[] = []

  // ============================
  // 3) Consulta a OMS
  // ============================

  for (const orderId of orderIds) {
    try {
      // Llamada autenticada a OMS
      const order = await ctx.clients.oms.getOrderWithAppToken(orderId, appKey, appToken)

      // Si OMS no devuelve nada, seguimos con el siguiente sufijo
      if (!order) continue

      ctx.vtex.logger.info({
        message: 'orderTracking:oms-success',
        orderId,
        status: order.status,
      })

      // Extraemos paquetes asociados a la orden
      const pkgs = (order.packageAttachment?.packages ?? []) as Array<{
        trackingNumber?: string | null
        trackingUrl?: string | null
      }>

      // Normalizamos trackingNumber y eliminamos vacíos
      const arr: Tracking[] = pkgs
        .map((p) => ({
          trackingNumber: (p.trackingNumber ?? '').trim(),
          trackingUrl: p.trackingUrl ?? null,
        }))
        .filter((t) => Boolean(t.trackingNumber))

      // Deduplicamos trackings dentro de la misma orden
      const uniq = Array.from(new Map(arr.map((t) => [t.trackingNumber, t])).values())

      // Guardamos la orden con su estado tal cual viene de OMS (cualquiera)
      orders.push({
        orderId: order.orderId ?? orderId,
        status: order.status ?? null,
        trackings: uniq,
      })
    } catch (e) {
      const anyError = e as any
      const statusCode = anyError?.response?.status

      // 404 es esperado cuando el sufijo no existe
      if (statusCode === 404) {
        ctx.vtex.logger.info({
          message: 'orderTracking:order-not-found',
          orderId,
        })
      } else {
        // Otros errores sí son relevantes
        ctx.vtex.logger.error({
          message: 'orderTracking: error fetching order from OMS',
          orderId,
          statusCode,
          data: anyError?.response?.data,
        })
      }

      continue
    }
  }

  // ============================
  // 4) Consolidación final
  // ============================

  // Consolidamos trackings únicos entre todas las órdenes encontradas
  const trackingsMap = new Map<string, Tracking>()

  for (const o of orders) {
    // Deduplicación global de trackings
    for (const t of o.trackings) {
      if (!trackingsMap.has(t.trackingNumber)) {
        trackingsMap.set(t.trackingNumber, t)
      }
    }
  }

  const vtexTrackings = Array.from(trackingsMap.values())

  // ============================
  // 5) Respuesta final
  // ============================

  ctx.status = 200
  ctx.set('content-type', 'application/json')
  ctx.body = {
    // orders incluye el status real de OMS para cada orderId encontrado
    orders,

    // Trackings consolidados (sin duplicados) entre todas las órdenes
    vtexTrackings,
  }

  await next()
}
