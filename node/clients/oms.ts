import { ExternalClient, IOContext, InstanceOptions } from '@vtex/api'

// Cliente HTTP para consumir VTEX OMS
export class OMSClient extends ExternalClient {
  constructor(ctx: IOContext, options?: InstanceOptions) {
    // Base URL del OMS según la cuenta donde corre la app
    super(`https://${ctx.account}.vtexcommercestable.com.br`, ctx, {
      ...options,
      headers: {
        Accept: 'application/json',
      },
    })
  }

  // Obtiene una orden desde OMS usando AppKey/AppToken
  public async getOrderWithAppToken(orderId: string, appKey: string, appToken: string) {
    return this.http.get(`/api/oms/pvt/orders/${orderId}`, {
      headers: {
        'X-VTEX-API-AppKey': appKey,
        'X-VTEX-API-AppToken': appToken,
      },
      // Métrica visible en VTEX IO
      metric: 'oms-get-order',
    })
  }
}
