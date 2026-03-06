import { IOClients } from '@vtex/api'
import { OMSClient } from './oms'

// Registro de clients disponibles en ctx.clients
export class Clients extends IOClients {
  // Cliente OMS reutilizable
  public get oms() {
    return this.getOrSet('oms', OMSClient)
  }
}
