import { Service } from '@vtex/api'
import { Clients } from './clients'
import type { CustomContext, State } from './typings'

// Handlers expuestos por las rutas
import { status } from './handlers/status'
import { orderTracking } from './handlers/orderTracking'

// Inicialización del servicio VTEX IO
export default new Service<Clients, State, CustomContext>({
  // Registro de clients disponibles en ctx.clients
  clients: {
    implementation: Clients,

    // Configuración por defecto para todos los clients
    options: {
      default: {
        // Número de reintentos ante fallos transitorios
        retries: 2,

        // Timeout por request HTTP (ms)
        timeout: 2000,
      },
    },
  },

  // Asociación ruta → handler
  routes: {
    status,
    orderTracking,
  },
})
