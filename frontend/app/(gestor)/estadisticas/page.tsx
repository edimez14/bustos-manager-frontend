/*
Por qué te di este código: expone la página /estadisticas del panel CMS con la carga inicial de métricas y gráficas interactivas.
Qué lógica usé: consulta /api/admin/analytics/summary en el servidor con la sesión autenticada y entrega el resumen al componente de gráficas en cliente.
Por qué este enfoque: evita esperas en blanco al abrir Estadísticas y protege el acceso según permisos reales del usuario.
Qué hace paso a paso: valida la sesión, solicita el resumen de los últimos 30 días al backend NestJS y renderiza AnalyticsDashboardCharts.
*/
import { adminGet } from "../../../lib/admin-api";
import { getAdminSession } from "../../../lib/admin-session";
import { AnalyticsDashboardCharts, type AnalyticsSummary } from "../../../features/analytics/analytics-dashboard-charts";

export default async function AnalyticsPage() {
  const { user } = await getAdminSession();
  const response = await adminGet("/api/admin/analytics/summary?range=30d", "content.read");
  if (!response.ok) throw new Error("No se pudieron cargar las estadísticas");
  const initial = await response.json() as AnalyticsSummary;
  const canManageDemo = process.env.BUSTOS_SITE_ENV !== "production" && user.permissions.includes("content.write");

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cms-text">Estadísticas del sitio</h1>
        <p className="mt-1 text-sm text-cms-muted">
          Tráfico, tiempos de lectura, canales de entrada, clics e historial de recorridos hacia consultas.
        </p>
      </div>
      <AnalyticsDashboardCharts initial={initial} canManageDemo={canManageDemo} />
    </main>
  );
}
