import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PriceChart from "../components/PriceChart";
import TradingViewOverview from "../components/TradingViewOverview";
import WorldLive from "../components/WorldLive";
import { tvTabsFor } from "../lib/tradingview";
import { useMarket } from "../state/Market";

type Mode = "aurum" | "tv";

export default function ChartPage() {
  const [params, setParams] = useSearchParams();
  const { symbols } = useMarket();
  const active = params.get("m") ?? "sjc";

  const meta = symbols.find((s) => s.alias === active || s.code === active);
  const code = meta?.code;
  const tvTabs = tvTabsFor(code);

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

  // Mặc định mở tab TradingView nếu mã có dữ liệu trên đó (chỉ XAUUSD);
  // tự reset mỗi khi đổi mã.
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => setMode(null), [code]);
  const effective: Mode = mode ?? (tvTabs ? "tv" : "aurum");

  const pick = (alias: string) => setParams({ m: alias });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page__title">Biểu đồ giá vàng</h1>
          <p className="page__sub">
            {tvTabs
              ? "Tab TradingView hiển thị biểu đồ chuyên sâu · Tab Aurum hiển thị lịch sử giá mua/bán trực tiếp."
              : "Đường liền nét thể hiện giá mua vào, đường nét đứt thể hiện giá bán ra theo khung thời gian chọn."}
          </p>
        </div>
        {tvTabs && (
          <div className="range-tabs" style={{ marginBottom: 0 }}>
            <button data-active={effective === "aurum"} onClick={() => setMode("aurum")}>
              Aurum
            </button>
            <button data-active={effective === "tv"} onClick={() => setMode("tv")}>
              TradingView
            </button>
          </div>
        )}
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel__head">
          <span className="panel__title">Vàng thế giới trực tuyến</span>
          <span className="meta">XAU/USD · Giá spot và tín hiệu kỹ thuật</span>
        </div>
        <div className="panel__body">
          <WorldLive />
        </div>
      </div>

      <div className="panel">
        <div className="panel__head">
          <span className="panel__title">Diễn biến giá theo loại vàng</span>
          <span className="meta">
            {effective === "tv" ? "Dữ liệu TradingView" : "Lịch sử 30 ngày · cập nhật theo tick"}
          </span>
        </div>
        <div className="panel__body">
          {effective === "tv" && tvTabs ? (
            <div>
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
              <TradingViewOverview
                symbol={tvTabs[0].tv}
                watchlist={tvTabs.slice(1).map((t) => t.tv)}
                height={520}
              />
            </div>
          ) : (
            <PriceChart
              symbol={active}
              onSymbolChange={pick}
              defaultRange="30d"
              height={420}
            />
          )}
        </div>
      </div>
    </div>
  );
}
