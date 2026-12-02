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
