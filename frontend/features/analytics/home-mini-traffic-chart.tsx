/*
Por qué te di este código: muestra una gráfica compacta de visitas de los últimos 7 días dentro del Escritorio principal sin recargar la vista.
Qué lógica usé: recibe la serie diaria resumida desde el servidor y la dibuja con Recharts AreaChart en el tono vino de Bustos Abogados.
Por qué este enfoque: da visibilidad inmediata de la actividad del sitio al iniciar sesión y enlaza directamente al panel completo de Estadísticas.
Qué hace paso a paso: muestra el total de visitas y visitantes recientes y renderiza el gráfico de área adaptable.
*/
"use client";

// código nuevo edizon
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export function HomeMiniTrafficChart({
  series,
}: {
  series: { label: string; views: number; sessions: number }[];
}) {
  const totalViews = series.reduce((sum, item) => sum + item.views, 0);

  return (
    <div
      className="relative h-44 w-full xl:min-h-44 xl:flex-1 xl:[&>.recharts-responsive-container]:absolute xl:[&>.recharts-responsive-container]:inset-0"
      role="img"
      aria-label={`Gráfico semanal de tráfico: ${totalViews.toLocaleString("es-CO")} visitas registradas en los últimos 7 días.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
          <defs>
            <linearGradient id="miniTrafficGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#690e13" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#690e13" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fontSize: "0.75rem", fill: "#57504b" }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2dcd3", fontSize: "12px" }} />
          <Area
            type="monotone"
            dataKey="views"
            name="Visitas"
            stroke="#690e13"
            strokeWidth={2}
            fill="url(#miniTrafficGrad)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
