import { useEffect, useMemo, useState } from "react";
import ChartView from "./ChartView";
import type { ChartPoint } from "./ChartView";
import LivePrice from "./LivePrice";
import TechGauge from "./TechGauge";
import { api } from "../lib/api";
import { changePct, fmtPct } from "../lib/format";
import { basePoints, mergeLive, useLiveSeries } from "../lib/useLiveSeries";
import type { HistoryPayload } from "../lib/types";
import { useMarket } from "../state/Market";

/** Panel vàng thế giới: giá spot XAUUSD theo tick (trái) + chỉ báo kỹ thuật (phải). */
export default function WorldLive() {
  const { quotes } = useMarket();
  const quote = quotes["XAUUSD"];
  const [hist, setHist] = useState<HistoryPayload | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .history("xauusd", 30)
      .then((d) => {
        if (alive) setHist(d);
      })
      .catch(() => {
        if (alive) setHist(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  const live = useLiveSeries(quote, "intraday");
  const points: ChartPoint[] = useMemo(
    () => (hist ? mergeLive(basePoints(hist, "24h"), live) : []),
    [hist, live],
  );
  const pct = quote ? changePct(quote.buy, quote.change_buy) : 0;
  const rising =
    points.length >= 2 ? points[points.length - 1].value >= points[0].value : pct >= 0;

  return (
    <div className="world-grid">
      <div>
        <div className="chart-head-row">
          <div className="row wrap">
            <span className="price-card__brand">Spot</span>
            <span className="muted" aria-hidden="true">·</span>
            <span style={{ fontWeight: 600 }}>XAU/USD</span>
            {quote ? (
              <LivePrice value={quote.buy} unit="USD" className="mono world-price" />
            ) : (
              <span className="mono world-price">—</span>
            )}
            <span className={`chip chip--${pct > 0 ? "up" : pct < 0 ? "down" : "flat"}`}>
              {fmtPct(pct)}
            </span>
          </div>
          <span className="meta" style={{ whiteSpace: "nowrap" }}>
            Cập nhật mỗi ~30 giây
          </span>
        </div>

        {points.length >= 2 ? (
          <ChartView
            points={points}
            positive={rising}
            height={300}
            unit="USD"
            fitKey={`xauusd:24h:${hist ? "ready" : "wait"}`}
          />
        ) : (
          <div className="empty">
            Đang gom dữ liệu biểu đồ thế giới…
            <br />
            <span className="meta">Đường giá sẽ hiển thị sau vài lần cập nhật.</span>
          </div>
        )}

        <p className="meta" style={{ marginTop: 8, marginBottom: 0 }}>
          Giá spot quốc tế 24 giờ gần nhất (USD/ounce).
        </p>
      </div>
      <TechGauge />
    </div>
  );
}
