import type { RecorderState, ServiceContext } from '@vtex/api'
import type { Clients } from './clients'

// State usado por VTEX para tracing, métricas y recorder
export type State = RecorderState

// Contexto tipado que recibirán todos los handlers
// Incluye:
// - ctx.clients (OMS)
// - ctx.vtex (account, logger, auth, etc.)
export type CustomContext = ServiceContext<Clients, State>
