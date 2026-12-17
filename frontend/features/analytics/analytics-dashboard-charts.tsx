/*
Por qué te di este código: muestra en gráficas interactivas cómo navegan los visitantes en Bustos Abogados (visitas, permanencia, origen, dispositivos, clics, recorridos y embudo hacia consultas).
Qué lógica usé: consume /api/admin/analytics/summary según el rango elegido (7d, 30d o 90d), renderiza gráficos adaptables con Recharts en la paleta de la firma y permite cargar o limpiar datos de demostración fuera de producción.
Por qué este enfoque: transforma eventos reales en información visual clara para tomar decisiones sin tablas pesadas, adaptándose limpiamente desde celular hasta monitor grande.
Qué hace paso a paso: recibe los datos iniciales del servidor, permite cambiar de rango o refrescar en vivo, dibuja seis bloques de gráficas interactivas y expone acciones para probar o limpiar datos demo.
*/
"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, RefreshCw, Sparkles, Trash2 } from "lucide-react";

export type AnalyticsSummary = {
  range: string;
  // código nuevo edizon
  periodFrom?: string;
  periodTo?: string;
  totals: {
    views: number;
    uniqueSessions: number;
    avgDurationSec: number;
    avgScrollDepth: number;
    totalClicks: number;
    contacts: number;
    conversionRate: number;
    hasDemoData: boolean;
  };
  dailySeries: { date: string; label: string; views: number; sessions: number; contacts: number }[];
  topPages: { path: string; label: string; views: number; avgDurationSec: number; avgScrollDepth: number }[];
  dwellPages: { path: string; label: string; views: number; avgDurationSec: number; avgScrollDepth: number }[];
  sources: { name: string; value: number; percent: number }[];
  devices: { name: string; value: number; percent: number }[];
  topInteractions: { label: string; href: string; clicks: number }[];
  journeys: { from: string; to: string; fromPath: string; toPath: string; count: number; percent: number }[];
  funnel: { stage: string; value: number }[];
  contactsByTopic: { topic: string; count: number }[];
};

const PALETTE = ["#690e13", "#c99354", "#171f2d", "#3b6e5c", "#8c4a32", "#6e6863"];

// Qué hace: convierte una duración en segundos a un formato legible tipo 1m 35s o 42s.
// Para qué: mostrar tiempos de permanencia claros en tarjetas y tooltips de gráficas.
// Pasos: divide entre 60 para obtener minutos y calcula el residuo en segundos.
// Cómo cambiarla: ajusta el formato si prefieres mostrar horas en sesiones largas.
function formatSeconds(sec: number): string {
  if (!sec || sec <= 0) return "0s";
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem ? `${mins}m ${rem}s` : `${mins}m`;
}

// código nuevo edizon
// Qué hace: detecta si la persona activó la preferencia del sistema para reducir movimiento.
// Para qué: desactivar animaciones en las gráficas de Recharts cuando la persona prefiere menos movimiento.
// Pasos: consulta matchMedia al montar el componente y escucha cambios mientras la página está abierta.
// Cómo cambiarla: agrega más consultas de accesibilidad o retorna un booleano fijo para pruebas.
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export function AnalyticsDashboardCharts({
  initial,
  canManageDemo,
}: {
  initial: AnalyticsSummary;
  canManageDemo: boolean;
}) {
  const [data, setData] = useState<AnalyticsSummary>(initial);
  const [range, setRange] = useState<"7d" | "30d" | "90d">(
    initial.range === "7d" || initial.range === "90d" ? initial.range : "30d",
  );
  const [busy, setBusy] = useState(false);
  // código nuevo edizon
  const [demoAction, setDemoAction] = useState<"seed" | "clear" | null>(null);
  const [error, setError] = useState<string>();
  const reducedMotion = usePrefersReducedMotion();

  async function loadRange(nextRange: "7d" | "30d" | "90d") {
    setRange(nextRange);
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch(`/api/admin/analytics/summary?range=${nextRange}`, { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudieron actualizar las estadísticas.");
      setData(await res.json() as AnalyticsSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando datos.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleDemo(action: "seed" | "clear") {
    // código nuevo edizon
    setBusy(true);
    setDemoAction(action);
    setError(undefined);
    try {
      const res = await fetch("/api/admin/analytics/demo", { method: action === "seed" ? "POST" : "DELETE" });
      if (!res.ok) throw new Error("No se pudo actualizar los datos de demostración.");
      await loadRange(range);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la acción.");
      setBusy(false);
    } finally {
      setDemoAction(null);
    }
  }

  const { totals } = data;
  const maxFunnel = Math.max(1, data.funnel[0]?.value ?? 1);
  // código nuevo edizon
  const avgDailyViews = data.dailySeries.length
    ? Math.round(totals.views / data.dailySeries.length)
    : 0;
  const leadPage = data.topPages[0];
  const leadDwell = data.dwellPages[0];
  const leadSource = data.sources[0];
  const leadDevice = data.devices[0];
  const leadInteraction = data.topInteractions[0];
  const leadJourney = data.journeys[0];
  const leadTopic = data.contactsByTopic[0];

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-cms-surface p-1 ring-1 ring-cms-border" role="group" aria-label="Período">
            {([
              { key: "7d", label: "7 días" },
              { key: "30d", label: "30 días" },
              { key: "90d", label: "90 días" },
            ] as const).map((item) => (
              <button
                key={item.key}
                type="button"
                disabled={busy}
                aria-pressed={range === item.key}
                onClick={() => void loadRange(item.key)}
                className={`min-h-11 rounded-lg px-3.5 text-xs font-semibold transition lg:min-h-9 ${
                  range === item.key ? "bg-cms-action text-white shadow-xs" : "text-cms-muted hover:text-cms-text"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {/* código nuevo edizon */}
          {data.periodFrom && data.periodTo && (
            <span className="text-xs font-medium text-cms-muted">
              Período: {data.periodFrom} a {data.periodTo}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageDemo && (
            totals.hasDemoData ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleDemo("clear")}
                className="cms-btn-secondary min-h-11 px-3 text-xs text-cms-error lg:min-h-9"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{demoAction === "clear" ? "Limpiando datos demo…" : "Limpiar datos demo"}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleDemo("seed")}
                className="cms-btn-secondary min-h-11 px-3 text-xs lg:min-h-9"
              >
                <Sparkles className="h-3.5 w-3.5 text-cms-gold-text" />
                <span>{demoAction === "seed" ? "Cargando datos demo…" : "Cargar datos de demostración"}</span>
              </button>
            )
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadRange(range)}
            className="cms-btn-secondary min-h-11 px-3 text-xs lg:min-h-9"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* código nuevo edizon */}
      {demoAction && (
        <div role="status" aria-live="polite" className="rounded-xl border border-cms-border bg-cms-surface-alt px-4 py-2.5 text-xs font-semibold text-cms-text">
          {demoAction === "seed"
            ? "Procesando y generando datos de demostración… por favor espera."
            : "Eliminando eventos de demostración… por favor espera."}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-cms-error">
          {error}
        </p>
      )}

      {totals.views === 0 && (
        <div className="cms-card border-cms-gold/40 bg-amber-50/50 p-5 text-sm text-cms-text">
          <p className="font-semibold">Todavía no hay visitas registradas en este período.</p>
          <p className="mt-1 text-xs text-cms-muted">
            Navega por la web pública (por ejemplo en <strong>http://127.0.0.1:3431</strong>) para registrar visitas, tiempos e interacciones reales en vivo, o pulsa <strong>Cargar datos de demostración</strong> arriba para previsualizar todas las gráficas para la presentación del jueves.
          </p>
        </div>
      )}

      {/* Compact Metric Strip */}
      <section aria-label="Indicadores clave" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Visitas totales", value: totals.views.toLocaleString("es-CO") },
          { label: "Visitantes únicos", value: totals.uniqueSessions.toLocaleString("es-CO") },
          { label: "Permanencia media", value: formatSeconds(totals.avgDurationSec) },
          { label: "Lectura media", value: `${totals.avgScrollDepth}%` },
          { label: "Interacciones (clics)", value: totals.totalClicks.toLocaleString("es-CO") },
          { label: "Consultas recibidas", value: `${totals.contacts} (${totals.conversionRate}%)` },
        ].map((kpi) => (
          <div key={kpi.label} className="cms-card p-3.5 sm:p-4">
            <p className="text-xs font-medium text-cms-muted">{kpi.label}</p>
            <p className="mt-1 text-xl font-bold tracking-tight text-cms-text sm:text-2xl">{kpi.value}</p>
          </div>
        ))}
      </section>

      {/* Main Timeline AreaChart */}
      <section className="cms-card p-5" aria-labelledby="chart-timeline">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="chart-timeline" className="text-base font-bold text-cms-text">
              Visitas, visitantes y consultas en el tiempo
            </h2>
            <p className="text-xs text-cms-muted">
              {totals.views > 0
                ? `Promedio de ${avgDailyViews.toLocaleString("es-CO")} visitas diarias (${totals.uniqueSessions.toLocaleString("es-CO")} visitantes únicos y ${totals.contacts} consultas en el período).`
                : "Evolución diaria de tráfico e interés comercial."}
            </p>
          </div>
        </div>
        <div
          className="h-72 w-full"
          role="img"
          aria-label={`Gráfico de área de visitas, visitantes únicos y consultas por día: ${totals.views} visitas totales, ${totals.uniqueSessions} visitantes únicos y ${totals.contacts} consultas.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.dailySeries} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="bustosViewsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#690e13" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#690e13" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="bustosSessionsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c99354" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#c99354" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5dfd7" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#57504b" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#57504b" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area type="monotone" dataKey="views" name="Visitas" stroke="#690e13" strokeWidth={2.2} fill="url(#bustosViewsGrad)" isAnimationActive={!reducedMotion} />
              <Area type="monotone" dataKey="sessions" name="Visitantes únicos" stroke="#c99354" strokeWidth={2} strokeDasharray="6 3" fill="url(#bustosSessionsGrad)" isAnimationActive={!reducedMotion} />
              <Area type="monotone" dataKey="contacts" name="Consultas" stroke="#171f2d" strokeWidth={2} strokeDasharray="2 3" dot={{ r: 3 }} fillOpacity={0} isAnimationActive={!reducedMotion} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Top Pages & Dwell Time */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="cms-card p-5" aria-labelledby="chart-top-pages">
          <h2 id="chart-top-pages" className="text-base font-bold text-cms-text">Páginas más visitadas</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadPage
              ? `Página principal: ${leadPage.label} con ${leadPage.views.toLocaleString("es-CO")} visitas.`
              : "Secciones y artículos que generan mayor volumen de tráfico."}
          </p>
          {data.topPages.length ? (
            <div
              className="h-64 w-full"
              role="img"
              aria-label={`Gráfico de barras horizontales con las páginas más visitadas. Principal: ${leadPage?.label ?? "sin datos"} con ${leadPage?.views ?? 0} visitas.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topPages} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5dfd7" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: "#57504b" }} allowDecimals={false} />
                  <YAxis type="category" dataKey="label" width={115} tick={{ fontSize: 12, fill: "#1c1917" }} />
                  <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }} />
                  <Bar dataKey="views" name="Visitas" fill="#690e13" radius={[0, 6, 6, 0]} isAnimationActive={!reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin visitas registradas aún.</p>}
        </section>

        <section className="cms-card p-5" aria-labelledby="chart-dwell-pages">
          <h2 id="chart-dwell-pages" className="text-base font-bold text-cms-text">Dónde se quedan más tiempo</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadDwell
              ? `Mayor permanencia media: ${leadDwell.label} con ${formatSeconds(leadDwell.avgDurationSec)} por visita.`
              : "Segundos promedio de lectura y atención por página."}
          </p>
          {data.dwellPages.length ? (
            <div
              className="h-64 w-full"
              role="img"
              aria-label={`Gráfico de barras horizontales de permanencia media por página. Mayor tiempo: ${leadDwell?.label ?? "sin datos"} con ${formatSeconds(leadDwell?.avgDurationSec ?? 0)}.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.dwellPages} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5dfd7" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: "#57504b" }} unit="s" />
                  <YAxis type="category" dataKey="label" width={115} tick={{ fontSize: 12, fill: "#1c1917" }} />
                  <Tooltip
                    formatter={(val) => [formatSeconds(Number(val)), "Tiempo medio"]}
                    contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }}
                  />
                  <Bar dataKey="avgDurationSec" name="Segundos promedio" fill="#c99354" radius={[0, 6, 6, 0]} isAnimationActive={!reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin tiempos de lectura registrados aún.</p>}
        </section>
      </div>

      {/* Sources & Devices Donuts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="cms-card p-5" aria-labelledby="chart-sources">
          <h2 id="chart-sources" className="text-base font-bold text-cms-text">Por dónde entran (fuentes)</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadSource
              ? `Canal principal: ${leadSource.name} con ${leadSource.percent}% (${leadSource.value} visitas).`
              : "Canales de origen desde donde llegan los visitantes."}
          </p>
          {data.sources.length ? (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div
                className="h-56 w-full"
                role="img"
                aria-label={`Gráfico circular de fuentes de tráfico. Canal principal: ${leadSource?.name ?? "sin datos"} con ${leadSource?.percent ?? 0} por ciento.`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.sources} dataKey="value" nameKey="name" innerRadius={50} outerRadius={82} paddingAngle={3} isAnimationActive={!reducedMotion}>
                      {data.sources.map((entry, idx) => (
                        <Cell key={entry.name} fill={PALETTE[idx % PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {data.sources.map((item, idx) => (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-medium text-cms-text">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} aria-hidden="true" />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-semibold text-cms-muted">{item.value} ({item.percent}%)</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin fuentes registradas aún.</p>}
        </section>

        <section className="cms-card p-5" aria-labelledby="chart-devices">
          <h2 id="chart-devices" className="text-base font-bold text-cms-text">Dispositivos</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadDevice
              ? `Dispositivo más usado: ${leadDevice.name} (${leadDevice.percent}% de las sesiones).`
              : "Distribución entre celular, computador y tablet."}
          </p>
          {data.devices.length ? (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div
                className="h-56 w-full"
                role="img"
                aria-label={`Gráfico circular de dispositivos. Mayor proporción en ${leadDevice?.name ?? "sin datos"} con ${leadDevice?.percent ?? 0} por ciento.`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.devices} dataKey="value" nameKey="name" innerRadius={50} outerRadius={82} paddingAngle={3} isAnimationActive={!reducedMotion}>
                      {data.devices.map((entry, idx) => (
                        <Cell key={entry.name} fill={PALETTE[(idx + 2) % PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {data.devices.map((item, idx) => (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-medium text-cms-text">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PALETTE[(idx + 2) % PALETTE.length] }} aria-hidden="true" />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-semibold text-cms-muted">{item.value} ({item.percent}%)</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin dispositivos registrados aún.</p>}
        </section>
      </div>

      {/* Interactions & Conversion Funnel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="cms-card p-5" aria-labelledby="chart-interactions">
          <h2 id="chart-interactions" className="text-base font-bold text-cms-text">Con qué interactúan más</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadInteraction
              ? `Elemento con más clics: ${leadInteraction.label} (${leadInteraction.clicks} clics).`
              : "Botones, WhatsApp y enlaces con más clics."}
          </p>
          {data.topInteractions.length ? (
            <div
              className="h-64 w-full"
              role="img"
              aria-label={`Gráfico de barras de interacciones más pulsadas. Principal: ${leadInteraction?.label ?? "sin datos"} con ${leadInteraction?.clicks ?? 0} clics.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topInteractions} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5dfd7" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: "#57504b" }} allowDecimals={false} />
                  <YAxis type="category" dataKey="label" width={115} tick={{ fontSize: 12, fill: "#1c1917" }} />
                  <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }} />
                  <Bar dataKey="clicks" name="Clics" fill="#171f2d" radius={[0, 6, 6, 0]} isAnimationActive={!reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin clics registrados aún.</p>}
        </section>

        <section className="cms-card p-5" aria-labelledby="chart-funnel">
          <h2 id="chart-funnel" className="text-base font-bold text-cms-text">Embudo hacia consulta</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {totals.contacts > 0
              ? `Conversión a consulta del ${totals.conversionRate}% (${totals.contacts} envíos desde ${totals.uniqueSessions} visitantes).`
              : "De la visita inicial hasta el envío real del formulario."}
          </p>
          <div
            className="space-y-3.5 pt-1"
            role="img"
            aria-label={`Embudo hacia consulta: ${data.funnel.map((step) => `${step.stage}: ${step.value}`).join(", ")}.`}
          >
            {data.funnel.map((step, idx) => {
              const pct = Math.round((step.value / maxFunnel) * 100);
              const widthPct = Math.max(6, pct);
              return (
                <div key={step.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-cms-text">{step.stage}</span>
                    <span className="font-bold text-cms-muted">{step.value.toLocaleString("es-CO")} · {pct}%</span>
                  </div>
                  <div className="h-7 w-full overflow-hidden rounded-lg bg-cms-surface-alt">
                    <div
                      className="flex h-full items-center rounded-lg px-2.5 text-xs font-bold text-white transition-all"
                      style={{ width: `${widthPct}%`, backgroundColor: PALETTE[idx % PALETTE.length] }}
                    >
                      {widthPct >= 20 ? `${pct}%` : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Navigation Journeys & Contact Topics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="cms-card p-5" aria-labelledby="chart-journeys">
          <h2 id="chart-journeys" className="text-base font-bold text-cms-text">Recorrido de los visitantes</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadJourney
              ? `Ruta más frecuente: de ${leadJourney.from} a ${leadJourney.to} (${leadJourney.percent}%).`
              : "Rutas de navegación más comunes entre páginas."}
          </p>
          {data.journeys.length ? (
            <ul className="space-y-3">
              {data.journeys.map((j) => (
                <li key={`${j.fromPath}-${j.toPath}`} className="space-y-1.5 rounded-xl bg-cms-surface-alt p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold text-cms-text">
                      <span>{j.from}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-cms-action" aria-hidden="true" />
                      <span className="text-cms-action">{j.to}</span>
                    </span>
                    <span className="font-bold text-cms-muted">{j.count} ({j.percent}%)</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-cms-gold" style={{ width: `${Math.max(8, j.percent)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin recorridos entre páginas registrados aún.</p>}
        </section>

        <section className="cms-card p-5" aria-labelledby="chart-topics">
          <h2 id="chart-topics" className="text-base font-bold text-cms-text">Consultas por tema jurídico</h2>
          <p className="mb-4 text-xs text-cms-muted">
            {leadTopic
              ? `Tema con más solicitudes: ${leadTopic.topic} (${leadTopic.count} consultas).`
              : "Asuntos reales recibidos en la bandeja de Contactos."}
          </p>
          {data.contactsByTopic.length ? (
            <div
              className="h-64 w-full"
              role="img"
              aria-label={`Gráfico de barras de consultas por tema jurídico. Principal: ${leadTopic?.topic ?? "sin datos"} con ${leadTopic?.count ?? 0} consultas.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.contactsByTopic} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5dfd7" vertical={false} />
                  <XAxis dataKey="topic" tick={{ fontSize: 12, fill: "#1c1917" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#57504b" }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }} />
                  <Bar dataKey="count" name="Consultas" fill="#3b6e5c" radius={[6, 6, 0, 0]} isAnimationActive={!reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-xs text-cms-muted">Sin consultas recibidas en este período.</p>}
        </section>
      </div>
    </div>
  );
}
