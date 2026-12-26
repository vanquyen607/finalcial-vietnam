import { useEffect, useMemo, useState } from "react";
import ChartView from "./ChartView";
import type { ChartPoint } from "./ChartView";
import { api } from "../lib/api";
import { changePct, fmtPct, fmtPrice, fmtSigned } from "../lib/format";
import { basePoints, mergeLive, useLiveSeries } from "../lib/useLiveSeries";
import type { HistoryPayload } from "../lib/types";
import { useMarket } from "../state/Market";

type Range = "24h" | "7d" | "30d";

const RANGES: { key: Range; label: string }[] = [
  { key: "24h", label: "24H" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
];

interface Props {
  symbol?: string;
  onSymbolChange?: (alias: string) => void;
  defaultRange?: Range;
  height?: number;
  compact?: boolean;
}

export default function PriceChart({
  symbol,
  onSymbolChange,
  defaultRange = "24h",
  height = 300,
  compact = false,
}: Props) {
  const { symbols, quotes } = useMarket();
  const [local, setLocal] = useState(symbol ?? "sjc");
  const [range, setRange] = useState<Range>(defaultRange);
  const [hist, setHist] = useState<HistoryPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const active = symbol ?? local;
  const pick = (alias: string) => {
    setLocal(alias);
    onSymbolChange?.(alias);
  };

  useEffect(() => {
    if (!symbols.length) return;
    let alive = true;
    setHist(null);
    setError(null);
    (async () => {
      try {
        const data = await api.history(active, 30);
        if (alive) setHist(data);
      } catch (e) {
        if (alive) setError(String(e));
      }
    })();
    return () => {
      alive = false;
    };
  }, [active, symbols.length]);

  const meta = useMemo(
    () => symbols.find((s) => s.alias === active || s.code === active),
    [symbols, active],
  );
  const quote = meta ? quotes[meta.code] : undefined;
  const unit = quote?.unit ?? meta?.unit ?? "VND";

  const live = useLiveSeries(quote, range === "24h" ? "intraday" : "daily");

  const points: ChartPoint[] = useMemo(() => {
    if (!hist) return [];
    return mergeLive(basePoints(hist, range), live);
  }, [hist, range, live]);

  const secondary: ChartPoint[] | undefined = useMemo(() => {
    if (!hist || range === "24h" || !quote || quote.sell <= 0) return undefined;
    const days = range === "7d" ? 7 : 30;
    const rows = hist.daily.slice(-days).filter((d) => d.sell > 0);
    return rows.length > 1 ? rows.map((d) => ({ time: d.date, value: d.sell })) : undefined;
  }, [hist, range, quote]);

  const stats = useMemo(() => {
    if (points.length < 2) return null;
    const values = points.map((p) => p.value);
    const first = values[0];
    const last = values[values.length - 1];
    return {
      high: Math.max(...values),
      low: Math.min(...values),
      change: last - first,
      pct: changePct(last, last - first),
    };
  }, [points]);

  const featuredSymbols = useMemo(() => symbols.filter((s) => s.featured), [symbols]);
  const groupedSymbols = useMemo(() => {
    const map = new Map<string, typeof symbols>();
    for (const s of symbols) {
      const list = map.get(s.brand) ?? [];
      list.push(s);
      map.set(s.brand, list);
    }
    return Array.from(map.entries());
  }, [symbols]);

  const pct = quote ? changePct(quote.buy, quote.change_buy) : 0;

  return (
    <div>
      {compact ? (
        <div className="range-tabs range-tabs--chips" style={{ marginBottom: 12 }}>
          {featuredSymbols.map((s) => (
            <button
              key={s.code}
              data-active={active === s.alias || active === s.code}
              onClick={() => pick(s.alias)}
            >
              {s.name}
            </button>
          ))}
        </div>
      ) : (
        <div className="symbol-picker">
          <div className="symbol-picker__bar">
            <select
              className="symbol-picker__select"
              value={meta?.alias ?? active}
              onChange={(e) => pick(e.target.value)}
              aria-label="Chọn loại vàng trên biểu đồ"
            >
              {groupedSymbols.map(([brand, items]) => (
                <optgroup key={brand} label={brand}>
                  {items.map((s) => (
                    <option key={s.code} value={s.alias}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="range-tabs range-tabs--chips">
              {featuredSymbols.map((s) => (
                <button
                  key={s.code}
                  data-active={active === s.alias || active === s.code}
                  onClick={() => pick(s.alias)}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="chart-head-row">
        <div className="row wrap">
          <span className="price-card__brand">{meta?.brand ?? "—"}</span>
          <span className="muted" aria-hidden="true">·</span>
          <span style={{ fontWeight: 600 }}>{meta?.name ?? "…"}</span>
          <span className="mono" style={{ fontWeight: 600, fontSize: 16 }}>
            {quote ? fmtPrice(quote.buy, unit) : "—"}
          </span>
          <span className={`chip chip--${pct > 0 ? "up" : pct < 0 ? "down" : "flat"}`}>
            {fmtPct(pct)}
          </span>
        </div>
        <div className="range-tabs" style={{ marginBottom: 0 }}>
          {RANGES.map((r) => (
            <button key={r.key} data-active={range === r.key} onClick={() => setRange(r.key)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="empty">{error}</div>
      ) : !hist ? (
        <div className="empty">Đang tải dữ liệu biểu đồ…</div>
      ) : points.length < 2 ? (
        <div className="empty">
          Chưa có dữ liệu biểu đồ cho loại này.
          <br />
          <span className="meta">Dữ liệu sẽ xuất hiện sau vài lần cập nhật giá.</span>
        </div>
      ) : (
        <ChartView
          points={points}
          secondary={secondary}
          positive={stats ? stats.change >= 0 : pct >= 0}
          height={height}
          unit={unit}
          fitKey={`${active}:${range}:${hist ? "ready" : "wait"}`}
        />
      )}

      {points.length >= 2 && (
        <div className="chart-legend">
          <span className="chart-legend__item">
            <span className="chart-legend__swatch" />
            <span>Giá mua vào</span>
          </span>
          {secondary && (
            <span className="chart-legend__item">
              <span className="chart-legend__swatch chart-legend__swatch--dashed" />
              <span>Giá bán ra</span>
            </span>
          )}
          {!compact && (
            <span className="meta" style={{ marginLeft: "auto" }}>
              Mã {meta?.code ?? "—"} · nguồn {hist?.source ?? "…"} · {hist?.daily.length ?? 0} ngày
            </span>
          )}
        </div>
      )}

      {!compact && stats && (
        <div className="stat-grid stat-grid--4" style={{ marginTop: 14 }}>
          <div className="stat">
            <div className="stat__k">Cao nhất kỳ</div>
            <div className="stat__v up">{fmtPrice(stats.high, unit)}</div>
          </div>
          <div className="stat">
            <div className="stat__k">Thấp nhất kỳ</div>
            <div className="stat__v down">{fmtPrice(stats.low, unit)}</div>
          </div>
          <div className="stat">
            <div className="stat__k">Thay đổi kỳ</div>
            <div className={`stat__v ${stats.pct >= 0 ? "up" : "down"}`}>
              {fmtSigned(stats.change, unit)}
            </div>
          </div>
          <div className="stat">
            <div className="stat__k">Biến động %</div>
            <div className={`stat__v ${stats.pct >= 0 ? "up" : "down"}`}>{fmtPct(stats.pct)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
