# Burundis Draft V6 — staging protegido

Una sala compartida para 16 jugadores. Visitantes de solo lectura; organizador y capitanes con claves privadas. Node 22, sin dependencias externas.

## Actualizar el repositorio
1. Copia estos archivos sobre el repositorio existente (no borres `.git`).
2. Si tienes autorización para alojar el soundtrack públicamente, copia el MP3 suministrado como `assets/soundtrack.mp3`. No se incluye música en este paquete. Ya no hay selector de archivos: el reproductor carga esa ruta automáticamente. Puede requerir pulsar Reproducir por políticas del navegador.
3. En Render > Environment agrega `ADMIN_TOKEN` con una clave aleatoria de 64 caracteres hexadecimales. Genera la clave localmente con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. No la pongas en Git ni la compartas con espectadores. Sin clave de al menos 32 caracteres, el servidor queda en solo lectura.
4. `git add .`, `git commit -m "Secure shared draft and default soundtrack"`, `git push`. Render reconstruirá el servicio si Auto-Deploy está habilitado.
5. Abre la URL pública: eres espectador. Pulsa Acceso privado e introduce ADMIN_TOKEN para administrar. Usa Enlaces de sala para entregar el enlace individual a cada capitán. El botón de revocar regenera los dos enlaces; reiniciar el draft también los invalida. No publiques los enlaces privados. Los permisos y los turnos se validan en el servidor.

## Persistencia
Por defecto se guarda un JSON con escritura atómica en `/app/data/draft.json` dentro de Docker. En Render Free el almacenamiento es efímero y puede perderse en reinicios o deployments. Para producción, usa un disco persistente montado, por ejemplo, en `/var/data`, establece `DATA_DIR=/var/data` y comprueba los permisos de escritura del usuario node. Un único proceso/instancia; no ejecutar múltiples réplicas contra el JSON. Haz backups. No migra las antiguas salas V5, que eran temporales/locales.

## Desarrollo local
`ADMIN_TOKEN=$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")` genera una variable de shell; guarda su valor de manera privada y ejecuta `export ADMIN_TOKEN; node server.js`. Abre http://localhost:3000. Para Docker: `docker build -t burundis .` y `docker run --rm -p 3000:3000 -e ADMIN_TOKEN burundis`.

## Pendientes antes del evento
Discord OAuth con IDs de usuarios y roles, sesiones revocables por usuario, autorización de espectadores si se desea restringir el acceso, rate limiting, backups y pruebas de carga, monitorización, dominio, derechos del soundtrack. No es un sistema de autenticación por cuenta: cualquier poseedor de una clave tiene sus permisos. Usa HTTPS. Los datos públicos del roster se entregan al navegador; nunca agregues contenido aún secreto.

## V8 — Draft y fase de grupos
- 30 s por pick y 30 s de reserva compartida por equipo; solo se consume tras agotar los 30 s normales. Reloj autoritativo por timestamps del servidor. Al agotar tiempo, solo el organizador puede confirmar un pick; no se elige al azar. El organizador puede pausar/reanudar. Deshacer un pick durante el draft conserva la reserva ya consumida y deja el reloj en pausa con un nuevo turno de 30 s. Los drafts anteriores en curso se migran en pausa.
- Tras el último pick, se abre /groups sin recargar la página. Se puede consultar el draft finalizado. Puntos de competencia iniciales 0, estado en pie y registro de rondas (azul, rojo, empate, pendiente). El organizador registra/corrige puntos, eliminaciones y resultados; no hay puntuación/eliminación automática mientras se define el formato. Reiniciar el draft borra también resultados de grupos.
- Mantener almacenamiento persistente y realizar pruebas en navegador y con varios usuarios antes del evento.

## V9 — Discord (opcional)
Crear una aplicación en https://discord.com/developers/applications. En OAuth2 > Redirects agregar exactamente https://reto-burundis.onrender.com/auth/discord/callback. Configurar en Render Environment, nunca en Git:
- DISCORD_CLIENT_ID: Application/Client ID.
- DISCORD_CLIENT_SECRET: OAuth2 Client Secret.
- DISCORD_REDIRECT_URI: URL anterior (si cambia el dominio, actualizar ambos sitios).
- DISCORD_ADMIN_IDS: IDs de Discord autorizados, separados por coma. No usar nombres de usuario para conceder permisos.
- DISCORD_PLAYER_IDS: objeto JSON de nombres exactos del roster a IDs de Discord como cadenas; ejemplo {"Jugador #16":"123456789012345678"} (ID ficticio). Un ID por persona. Actualizar si se renombra un jugador. Un participante solo obtiene permiso de capitán cuando el administrador lo elige como tal.
- DISCORD_WEBHOOK_URL (opcional): URL secreta del webhook de un canal autorizado para anuncios. Discord > Ajustes del servidor > Integraciones > Webhooks. No hace falta instalar un bot ni darle permisos administrativos.
OAuth2 usa solo identify, state, PKCE, sesiones opacas HttpOnly/SameSite y Secure en HTTPS. Sesiones de 12 horas en memoria, se pierden al reiniciar. No almacena access/refresh tokens, no solicita correo ni mensajes. Mostrar aviso de privacidad antes de producción. Acceso por clave existente sigue funcionando; Discord no concede permisos por pertenecer al servidor. La asignación de roles de Discord y slash commands no están implementados. Los anuncios se envían tras guardar acciones, sin menciones automáticas, en cola en memoria y sin garantía de entrega; los fallos no bloquean el draft. No habilitar webhook hasta que se quiera anunciar públicamente el evento. Probar con un canal privado de pruebas primero.

## V9.1 — Team Clash
Organizador: elegir A (clash, 3.5 s), B (versus con los 16 retratos, 5.5 s), ambas (9 s) o desactivar, y guardar. La selección se conserva en el estado compartido. Las vistas previas son locales y no modifican picks ni envían webhooks; antes de completar el draft utilizan equipos de ejemplo. No se ofrecen durante picks activos. Al finalizar en vivo se reproduce el estilo guardado y se pasa a grupos; los visitantes que llegan después abren grupos directamente. Se puede omitir la presentación. Respeta preferencias de movimiento reducido. Los promedios siguen excluyendo perfiles no valorados; ahora se muestran cobertura, cifras por eje, total y cambio de equipo. Si el promedio no cambia matemáticamente, no se inventa movimiento. Persistencia sujeta al disco de Render.

## Recuperación de habilidades
Antes de un deploy, el organizador puede descargar un JSON de habilidades desde el panel Respaldo de habilidades. El navegador conserva la última captura no vacía y la de mayor cobertura confirmadas por el servidor; no se sobrescribe el mejor respaldo con uno parcial o vacío. No contiene credenciales ni IDs de Discord. Importar un JSON o restaurar el respaldo local requiere rol de organizador, draft no iniciado, nombres y rúbricas coincidentes y cinco puntuaciones de 0 a 5 que sumen 16. Solo reemplaza los perfiles incluidos. El respaldo local no protege picks ni rondas y puede perderse si se borran datos del navegador. Para proteger todo el estado, adjuntar un disco persistente al servicio de Render y montar en /app/data (ruta actual de Docker), o usar una ruta de montaje alternativa con DATA_DIR configurada y permisos de escritura del usuario node. Un disco nuevo no recupera archivos eliminados en despliegues anteriores. Antes de migrar, exportar datos existentes; verificar una escritura y reinicio controlado antes de cargar estadísticas definitivas.

## V9.2 — Disponibilidad de mandos
Antes del draft, el organizador puede marcar cada participante como Tiene mando, Sin mando o Por confirmar desde el panel de disponibilidad (guardado por selección) o en su perfil (Guardar mando, independiente de habilidades). Los capitanes y espectadores ven los iconos y totales en vivo, incluso durante grupos; los conteos de grupos solo incluyen participantes en competencia. El dato es informativo, no bloquea picks ni modifica el presupuesto de 16 puntos. Se guarda en el JSON existente, se conserva en un reset, se traslada al renombrar y se elimina al quitar un jugador. Los registros antiguos se migran sin tocar habilidades, picks o resultados; todos comienzan por confirmar. El respaldo JSON admite mandos y habilidades; archivos anteriores sin mandos se importan sin cambiar mandos. El mejor respaldo local se conserva si la cobertura de cualquiera de los dos tipos disminuye; exportar los datos actuales después de configurarlos. Mantener DATA_DIR en disco persistente.
