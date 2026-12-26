import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { TechnicalsPayload } from "../lib/types";

const TFS: { key: string; label: string; short: string }[] = [
  { key: "60", label: "1 giờ", short: "1H" },
  { key: "240", label: "4 giờ", short: "4H" },
  { key: "1D", label: "1 ngày", short: "1D" },
];

const SEG_KEYS = ["strong_sell", "sell", "neutral", "buy", "strong_buy"] as const;

const SEG_COLORS = [
  "var(--down)",
  "color-mix(in srgb, var(--down) 52%, var(--muted))",
  "var(--ink-rule)",
  "color-mix(in srgb, var(--up) 52%, var(--muted))",
  "var(--up)",
];

export function ratingOf(v: number): { key: string; label: string } {
  if (v <= -0.5) return { key: "strong_sell", label: "Bán mạnh" };
  if (v < -0.1) return { key: "sell", label: "Bán" };
  if (v <= 0.1) return { key: "neutral", label: "Trung lập" };
  if (v < 0.5) return { key: "buy", label: "Mua" };
  return { key: "strong_buy", label: "Mua mạnh" };
}

function ratingColor(key: string): string {
  switch (key) {
    case "strong_sell":
    case "sell":
      return "var(--down)";
    case "buy":
    case "strong_buy":
      return "var(--up)";
    default:
      return "var(--ink-2)";
  }
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => {
    const rad = (a * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
  };
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function Meter({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  const r = ratingOf(value);
  const clamped = Math.max(-1, Math.min(1, value));
  const left = ((clamped + 1) / 2) * 100;
  return (
    <div className="gauge-meter">
      <span className="gauge-meter__name">{label}</span>
      <span className="gauge-meter__track">
        <span
          className="gauge-meter__mark"
          style={{ left: `${left}%`, background: ratingColor(r.key) }}
        />
      </span>
      <span className="gauge-meter__val" style={{ color: ratingColor(r.key) }}>
        {r.label}
      </span>
    </div>
  );
}

export function useTechnicals(): TechnicalsPayload | null {
  const [data, setData] = useState<TechnicalsPayload | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const d = await api.technicals();
        if (alive) setData(d);
      } catch {
        /* giữ bản cũ; lần tải sau thử lại */
      }
    };
    void load();
    const t = window.setInterval(load, 60_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);
  return data;
}

export default function TechGauge({ compact = false }: { compact?: boolean }) {
  const data = useTechnicals();
  const [tf, setTf] = useState("1D");

  if (!data) return <div className="empty">Đang tải chỉ báo kỹ thuật…</div>;
  const frame = data.frames[tf] ?? data.frames["1D"];
  if (!frame) return <div className="empty">Chưa có dữ liệu kỹ thuật.</div>;

  const clampedAll = Math.max(-1, Math.min(1, frame.all));
  const angleDeg = 180 - ((clampedAll + 1) / 2) * 180;
  const rad = (angleDeg * Math.PI) / 180;
  const cx = 110;
  const cy = 104;
  const rArc = 82;
  const needleLen = 68;
  const tipX = cx + needleLen * Math.cos(rad);
  const tipY = cy - needleLen * Math.sin(rad);
  const perpX = Math.sin(rad) * 2.4;
  const perpY = Math.cos(rad) * 2.4;
  const baseLeftX = cx - perpX;
  const baseLeftY = cy - perpY;
  const baseRightX = cx + perpX;
  const baseRightY = cy + perpY;
  const color = ratingColor(frame.rating);

  const ticks = [0, 36, 72, 90, 108, 144, 180];

  return (
    <div className="gauge">
      <div className="gauge__head">
        <span className="meta">XAU/USD</span>
        <div className="range-tabs" style={{ marginBottom: 0 }}>
          {TFS.map((t) => (
            <button key={t.key} data-active={tf === t.key} onClick={() => setTf(t.key)}>
              {compact ? t.short : t.label}
            </button>
          ))}
        </div>
      </div>

      <svg className="gauge__svg" viewBox="0 8 220 106" role="img" aria-label={frame.label}>
        {/* Subtle inner reference arc */}
        <path
          d={arcPath(cx, cy, rArc - 11, 180, 0)}
          fill="none"
          stroke="var(--rule)"
          strokeWidth={1}
        />

        {/* Crisp radial tick marks */}
        {ticks.map((deg) => {
          const a = (deg * Math.PI) / 180;
          const isMid = deg === 90;
          const rIn = rArc - (isMid ? 14 : 11);
          const rOut = rArc - 6;
          return (
            <line
              key={deg}
              x1={(cx + rIn * Math.cos(a)).toFixed(1)}
              y1={(cy - rIn * Math.sin(a)).toFixed(1)}
              x2={(cx + rOut * Math.cos(a)).toFixed(1)}
              y2={(cy - rOut * Math.sin(a)).toFixed(1)}
              stroke={isMid ? "var(--ink-rule)" : "var(--rule)"}
              strokeWidth={isMid ? 1.5 : 1}
            />
          );
        })}

        {/* 5 precision architectural arc segments */}
        {SEG_COLORS.map((c, i) => {
          const start = 180 - i * 36 - (i === 0 ? 0 : 1.4);
          const end = 180 - (i + 1) * 36 + (i === 4 ? 0 : 1.4);
          const active = frame.rating === SEG_KEYS[i];
          return (
            <path
              key={SEG_KEYS[i]}
              d={arcPath(cx, cy, rArc, start, end)}
              fill="none"
              stroke={c}
              strokeWidth={active ? 7.5 : 5.5}
              strokeLinecap="butt"
              opacity={active ? 1 : 0.34}
            />
          );
        })}

        {/* Tapered precision pointer needle */}
        <polygon
          points={`${tipX.toFixed(1)},${tipY.toFixed(1)} ${baseLeftX.toFixed(1)},${baseLeftY.toFixed(1)} ${baseRightX.toFixed(1)},${baseRightY.toFixed(1)}`}
          fill="var(--ink)"
        />
        <circle cx={cx} cy={cy} r={4.5} fill="var(--surface-1)" stroke="var(--ink)" strokeWidth={1.75} />
        <circle cx={cx} cy={cy} r={1.6} fill="var(--ink)" />
      </svg>

      <div className="gauge__scale-labels" aria-hidden="true">
        <span>Bán mạnh</span>
        <span>Trung lập</span>
        <span>Mua mạnh</span>
      </div>

      <div className="gauge__readout">
        <span className="gauge__label" style={{ color }}>
          {frame.label}
        </span>
        <span className="gauge__value">
          {frame.all > 0 ? "+" : ""}
          {frame.all.toFixed(2)}
        </span>
      </div>

      <div className="gauge__sub">
        <Meter label="Dao động" value={frame.other} />
        <Meter label="Trung bình động" value={frame.ma} />
      </div>

      <div className="gauge__foot">
        <span>Khung {TFS.find((t) => t.key === tf)?.label ?? tf}</span>
        <span>{data.stale ? "Dữ liệu lưu đệm" : "TradingView"}</span>
      </div>
    </div>
  );
}
