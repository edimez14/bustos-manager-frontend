# Bustos Manager · Panel editorial

Panel Next.js para editar páginas, artículos y componentes globales. Requiere la [API de Bustos Manager](https://github.com/edimez14/bustos-manager-backend) y el sitio del cliente con su integración de vistas previas.

## Desarrollo

Con Node.js 24, entra en frontend y ejecuta `npm ci`. Configura las URL de .env.example en frontend/.env.local y ejecuta `npm run dev`. Abre el panel en http://127.0.0.1:3410/acceso.

Para comprobar tipos y compilar ejecuta `npm run typecheck` y `npm run build`. Desde la raíz puedes construir el contenedor con `docker build -f frontend/Dockerfile .`.

La prueba de navegador en ops/qa requiere un entorno de demostración local, Playwright y la cuenta de prueba del backend. No se incluyen credenciales ni contenidos de cliente.
