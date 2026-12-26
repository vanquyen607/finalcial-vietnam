import { Link } from "react-router-dom";
import { changePct, fmtPct, fmtPrice, fmtSigned, tone } from "../lib/format";
import { useExtras } from "../lib/useExtras";

/** Dải tóm tắt nhanh 4 thị trường: Bạc, Xăng dầu, VN-Index, Ngoại tệ. */
export default function MarketStrip() {
  const { data } = useExtras();

  if (
    !data ||
    (!data.silver && !data.silver_domestic && !data.fx && !data.fuel && !data.indices && !data.crypto)
  )
    return null;

  const { silver, silver_domestic: silverVn, fx, fuel } = data;
  const vni = data.indices?.items.find((i) => i.code === "VNINDEX");
  const btc = data.crypto?.items.find((c) => c.code === "BTC");
  const domestic = silverVn?.items ?? [];
  const headlineSilver =
    domestic.find((i) => i.brand === "DOJI" && i.sell) ?? domestic.find((i) => i.sell);
  const headlineFuel = fuel?.items.find((i) => i.name.includes("95")) ?? fuel?.items[0];
  const usd = fx?.items.find((c) => c.code === "USD") ?? fx?.items[0];

  return (
    <section className="extras" aria-label="Bạc, xăng dầu, chứng khoán và ngoại tệ">
      {(silver || domestic.length > 0) && (
        <Link to="/silver" className="extras__card extras__card--link">
          <div className="extras__head">
            <span className="extras__title">Bạc thế giới</span>
            <span className="extras__cta">Chi tiết →</span>
          </div>
          <div className="extras__body">
            {silver ? (
              <>
                <div className="extras__big">
                  <strong>{fmtPrice(silver.price_usd, "USD")}</strong>
                  <span className="extras__unit">USD/oz</span>
                  <span className={`chip chip--${tone(silver.change_usd)}`}>
                    {fmtPct(changePct(silver.price_usd, silver.change_usd))}
                  </span>
                </div>
                <p className="extras__note">
                  {headlineSilver?.sell
                    ? `${headlineSilver.brand}: ${fmtPrice(headlineSilver.sell, "VND")} đ/lượng`
                    : `${domestic.length} sản phẩm trong nước`}
                </p>
              </>
            ) : (
              <div className="extras__big">
                <strong>{headlineSilver?.sell ? fmtPrice(headlineSilver.sell, "VND") : "—"}</strong>
                <span className="extras__unit">đ/lượng</span>
              </div>
            )}
          </div>
        </Link>
      )}

      {fuel && headlineFuel && (
        <Link to="/fuel" className="extras__card extras__card--link">
          <div className="extras__head">
            <span className="extras__title">Xăng dầu · {fuel.source}</span>
            <span className="extras__cta">Bảng giá →</span>
          </div>
          <div className="extras__body">
            <div className="extras__big">
              <strong>{fmtPrice(headlineFuel.zone1, "VND")}</strong>
              <span className="extras__unit">đ/lít</span>
              {headlineFuel.change !== 0 && (
                <span className={`chip chip--${tone(headlineFuel.change)}`}>
                  {fmtSigned(headlineFuel.change, "VND")}
                </span>
              )}
            </div>
            <p className="extras__note">
              {headlineFuel.name} (Vùng 1) · {fuel.items.length} mặt hàng
            </p>
          </div>
        </Link>
      )}

      {vni && (
        <Link to="/market" className="extras__card extras__card--link">
          <div className="extras__head">
            <span className="extras__title">VN-Index</span>
            <span className="extras__cta">Tổng hợp →</span>
          </div>
          <div className="extras__body">
            <div className="extras__big">
              <strong>
                {vni.close.toLocaleString("vi-VN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
              <span className="extras__unit">điểm</span>
              <span className={`chip chip--${tone(vni.change)}`}>{fmtPct(vni.change_pct)}</span>
            </div>
            <p className="extras__note">
              {btc
                ? `BTC ${fmtPrice(btc.usd, "USD")} USD · Chứng khoán, dầu, DXY`
                : "Chứng khoán, crypto, dầu thô, DXY"}
            </p>
          </div>
        </Link>
      )}

      {fx && usd && (
        <Link to="/fx" className="extras__card extras__card--link">
          <div className="extras__head">
            <span className="extras__title">Ngoại tệ · {usd.code}</span>
            <span className="extras__cta">Tỷ giá →</span>
          </div>
          <div className="extras__body">
            <div className="extras__big">
              <strong>{usd.sell != null ? fmtPrice(usd.sell, "VND") : "—"}</strong>
              <span className="extras__unit">VND bán ra</span>
            </div>
            <p className="extras__note">
              Mua vào {usd.buy != null ? fmtPrice(usd.buy, "VND") : "—"} · {fx.items.length} ngoại tệ
            </p>
          </div>
        </Link>
      )}
    </section>
  );
}
