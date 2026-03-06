import type { CustomContext } from '../typings'

// Endpoint simple para validar que el servicio está activo
export async function status(ctx: CustomContext, next: () => Promise<void>) {
  // Respuesta HTTP OK
  ctx.status = 200

  // Forzamos respuesta JSON
  ctx.set('content-type', 'application/json')

  // Body simple y determinístico
  ctx.body = { ok: true }

  // Continuamos el middleware chain
  await next()
}
