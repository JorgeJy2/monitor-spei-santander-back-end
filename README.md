# spei-monitor

Monitor en tiempo real del estado de conexión de instituciones al SPEI (Banxico). Consulta el endpoint oficial, persiste histórico en MongoDB, detecta **DESCONEXION** / **RECONEXION**, notifica por **WebSocket** y **email** cuando la desconexión supera un umbral configurable.

## Requisitos

- Node.js **18+** (usa `fetch` nativo)
- MongoDB 6+ (7 recomendado)
- Docker / Docker Compose (opcional, recomendado en producción)

## Configuración

1. Copia variables de entorno:

   ```bash
   cp .env.example .env
   ```

2. Edita `.env`: `MONGO_URI`, SMTP (`SMTP_*`, `EMAIL_FROM`, `EMAIL_TO`), `PORT`.

3. Ajusta `config/config.json` (URL Banxico, intervalos, horario, retención, rate limit, reintentos).

4. Los **5 bancos** monitoreados están en `config/banks.json` (`nombre`, `periodo` con valor `AUTO` = `YYYYMMDD` del día). Solo se envían esas instituciones en el cuerpo del `POST`.

### Horarios y umbral

- Horario de scraping: `operationStartHour` / `operationEndHour` (por defecto 9–18, hora **local del servidor**). Define `TZ` en el entorno o en Docker para fijar zona horaria.
- `alertThresholdSeconds`: si la desconexión (`flag_conexion: "0"`) supera este tiempo, se envía **un solo correo** por incidente; al reconectar se reinicia el ciclo.

## Ejecución local

```bash
npm install
# MongoDB debe estar accesible en MONGO_URI
npm start
```

- API: `http://localhost:3000`
- WebSocket: `ws://localhost:3000/ws` (solo mensajes ante **cambios** de estado)

## Docker Compose (producción)

```bash
cp .env.example .env
# Edita .env (SMTP, EMAIL_TO, etc.)
docker compose up -d --build
```

- MongoDB: volumen `mongo_data`
- Logs de la app: volumen `app_logs` (Winston escribe también en `logs/` dentro del contenedor)

Variables útiles en `.env` para Compose:

- `MONGO_URI=mongodb://mongodb:27017/spei-monitor` (hostname = servicio `mongodb`)
- `PORT=3000`

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/health` | Salud del servicio |
| GET | `/api/status/current` | Estado actual de los 5 bancos |
| GET | `/api/status/:banco` | Estado de un banco (`SANTANDER`, `BBVA_MEXICO`, nombre legible, etc.) |
| GET | `/api/history?bank=XXX&from=YYYY-MM-DD&to=YYYY-MM-DD` | Eventos históricos |

Rate limiting global en rutas `/api/*` (ventana y máximo en `config.json`).

## WebSocket

- Conectar a `/ws`.
- Tras cada cambio detectado se envía un JSON, por ejemplo:

  ```json
  {
    "type": "connection_change",
    "bankKey": "SANTANDER",
    "nombre": "SANTANDER",
    "previousFlag": "1",
    "newFlag": "0",
    "eventId": "...",
    "at": "2026-04-04T12:00:00.000Z"
  }
  ```

No se envían heartbeats ni el estado en cada poll, solo cuando cambia el `flag_conexion`.

## Modelo de datos (MongoDB)

| Colección | Uso |
|-----------|-----|
| `raw_logs` | Respuesta cruda de Banxico + metadatos (`document`, `httpStatus`, `contentType`, `createdAt`) |
| `connections` | Estado actual por banco (`flag_conexion`, `disconnectedAt`, `lastConnectedAt`, `alertEmailSent`, `telegramAlertSent`, `periodo`, etc.) |
| `events` | Histórico `DESCONEXION` / `RECONEXION` |

Limpieza diaria a las **00:00** (hora local del servidor): borra `raw_logs` y `events` más antiguos que `historyRetentionDays`.

## Consulta a Banxico

- `POST` a `banxicoUrl` con cuerpo JSON: array de objetos `{ nombre, periodo, flag_conexion }` generado solo desde `config/banks.json`.
- Reintentos con **backoff exponencial** (`maxFetchAttempts`, `backoffInitialMs`, `backoffMaxMs`).
- Si el formato de respuesta real difiere, ajusta `src/utils/responseParser.js` o abre un issue interno: el parser admite varias claves comunes (`instituciones`, `bancos`, etc.) y coincide por `nombre`.

## Scripts

- `npm start` — arranque producción
- `npm run dev` — `node --watch` (Node 18+)

## Licencia

MIT
