# Order Tracking (VTEX IO)

Componente **full stack** para consultar el estado y las guías de envío de un pedido usando **VTEX OMS**.  
Incluye **endpoint backend** (`/_v/order-tracking`) y **componente React** para que el usuario ingrese su número de orden y vea las guías asociadas.

---

## 📌 Información del componente

- **Nombre:** `component-order-tracking`
- **Vendor:** `asylummarketing`
- **Versión:** `0.0.1`
- **Componente principal:** `custom-order-tracking` → `orderTracking`
- **Descripción:** Order tracking usando VTEX OMS
- **Builders:** react 3.x, node 6.x, store 0.x

---

## 🧩 Instalación

```bash
vtex install asylummarketing.component-order-tracking
```

---

## ⚙️ App Settings (requerido)

Configura en VTEX IO Admin:

- `omsAppKey`
- `omsAppToken`

Estas credenciales **solo se usan en backend**.

---

## 🚀 Uso en Store Framework

### interfaces.json
```json
{
  "custom-order-tracking": {
    "component": "orderTracking"
  }
}
```

### Template
```json
{
  "store.custom#order-tracking": {
    "blocks": ["custom-order-tracking"]
  }
}
```

---

## 🔌 Endpoints

- `GET /_status`
- `GET /_v/order-tracking?referencia=1579410989029`

---

## 🧠 Lógica

- Normaliza el número de orden (con o sin -01).
- Consulta OMS probando sufijos -01 a -10.
- Extrae y deduplica guías (`trackingNumber`).
- Maneja estados: idle, loading, success, processing, error.

---

## 🎨 CSS Handles

Ver listado completo en el código fuente del componente (`OrderTracking.tsx`).

---

## 🧑‍💻 Autor

Desarrollado por Rubén Darío Suárez  
📧 [rsuarez@asylummarketing.com](mailto:rsuarez@asylummarketing.com)

---

## 📄 Licencia

MIT
