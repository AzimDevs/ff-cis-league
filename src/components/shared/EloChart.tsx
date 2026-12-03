"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";

export interface EloPoint {
  date: string;
  elo: number;
}

interface TooltipPayloadPoint extends EloPoint {
  label: string;
}

function EloTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as TooltipPayloadPoint;
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5">
      <div className="text-[10px] text-muted-foreground">
        {new Date(point.date).toLocaleString("ru-RU", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </div>
      <div className="font-display text-sm font-bold tabular-nums">
        {point.elo} <span className="text-[10px] font-semibold text-muted-foreground">ЭЛО</span>
      </div>
    </div>
  );
}

export function EloChart({
  data,
  height = 190,
}: {
  data: EloPoint[];
  height?: number;
}) {
  const points = data.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
    }),
  }));

  if (points.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground"
        style={{ height }}
      >
        Недостаточно матчей для графика — сыграй ещё, и кривая ЭЛО появится здесь
      </div>
    );
  }

  const elos = points.map((p) => p.elo);
  const min = Math.min(...elos);
  const max = Math.max(...elos);
  const pad = Math.max(20, Math.round((max - min) * 0.15));

  return (
    <div style={{ height }} role="img" aria-label="График изменения ЭЛО">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            minTickGap={32}
          />
          <YAxis
            domain={[min - pad, max + pad]}
            tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }}
            content={<EloTooltip />}
          />
          <Area
            type="monotone"
            dataKey="elo"
            stroke="var(--accent-primary)"
            strokeWidth={2}
            fill="var(--accent-primary)"
            fillOpacity={0.06}
            dot={false}
            activeDot={{ r: 3.5, fill: "var(--accent-primary)", stroke: "none" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
