import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getApiToken, setApiToken } from "../lib/api";
import { fmtClock } from "../lib/format";
import { useTheme } from "../lib/useTheme";
import { useMarket } from "../state/Market";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function Settings() {
  const { status, connected, quoteList, refresh } = useMarket();
  const { theme, setTheme } = useTheme();
  const [health, setHealth] = useState<{ clients: number; status: { polls?: number } } | null>(null);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [notify, setNotify] = useState<string>("—");
  const [installed, setInstalled] = useState(false);
  const [token, setToken] = useState(() => getApiToken());
  const [tokenSaved, setTokenSaved] = useState(false);

  const saveToken = () => {
    const v = token.trim();
    setApiToken(v);
    setToken(v);
    setTokenSaved(true);
    window.setTimeout(() => setTokenSaved(false), 1500);
  };

  useEffect(() => {
    void api.health().then(setHealth).catch(() => setHealth(null));
    const id = window.setInterval(() => {
      void api.health().then(setHealth).catch(() => undefined);
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if ("Notification" in window) setNotify(Notification.permission);
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice;
    setInstallEvt(null);
  };

  const askNotify = async () => {
    if (!("Notification" in window)) return;
    const r = await Notification.requestPermission();
    setNotify(r);
  };

  const notifyLabel =
    notify === "granted" ? "Đã cho phép" : notify === "denied" ? "Đã chặn" : "Chưa cấp quyền";

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page__title">Cài đặt</h1>
          <p className="page__sub">Tùy chỉnh giao diện, thông báo và cấu hình kết nối dữ liệu.</p>
        </div>
        <div className="page-head__actions">
          <button className="btn btn--ghost btn--sm" onClick={() => void refresh()}>
            Làm mới dữ liệu
          </button>
        </div>
      </div>

      <div className="split">
        <section className="panel">
          <div className="panel__head">
            <span className="panel__title">Nguồn dữ liệu</span>
          </div>
          <div className="panel__body">
            <div className="list-row">
              <div>
                <div className="list-row__name">Nguồn giá</div>
                <div className="list-row__meta">
                  {status.source === "mock" ? "Dữ liệu mô phỏng" : status.source || "Đang khởi tạo"}
                </div>
              </div>
              <span
                className={`chip ${
                  status.state === "live" ? "chip--up" : status.state === "error" ? "chip--down" : "chip--flat"
                }`}
              >
                {status.state === "live" ? "Trực tuyến" : status.state === "error" ? "Lỗi" : status.state}
              </span>
            </div>

            <div className="list-row">
              <div>
                <div className="list-row__name">WebSocket</div>
                <div className="list-row__meta">
                  {connected ? "Đang kết nối" : "Ngắt kết nối — đang tự nối lại"}
                </div>
              </div>
              <span className={`chip ${connected ? "chip--up" : "chip--down"}`}>
                {connected ? "Hoạt động" : "Ngắt"}
              </span>
            </div>

            <div className="list-row">
              <div>
                <div className="list-row__name">Lần cập nhật cuối</div>
                <div className="list-row__meta">
                  {status.last_success ? fmtClock(status.last_success) : "—"} · {status.polls ?? 0} lượt
                  {health ? ` · ${health.clients} kết nối` : ""}
                </div>
              </div>
              <span className="mono">{quoteList.length} mã</span>
            </div>

            {status.last_error && (
              <div className="list-row">
                <div>
                  <div className="list-row__name down">Lỗi gần nhất</div>
                  <div className="list-row__meta">{status.last_error}</div>
                </div>
              </div>
            )}
          </div>
        </section>

        <div>
          <section className="panel">
            <div className="panel__head">
              <span className="panel__title">Giao diện hiển thị</span>
            </div>
            <div className="panel__body">
              <div className="list-row">
                <div>
                  <div className="list-row__name">Chế độ màu</div>
                  <div className="list-row__meta">Đồng bộ tự động trên toàn bộ hệ thống</div>
                </div>
                <div className="range-tabs" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    data-active={theme === "light"}
                    onClick={() => setTheme("light")}
                  >
                    Sáng
                  </button>
                  <button
                    type="button"
                    data-active={theme === "dark"}
                    onClick={() => setTheme("dark")}
                  >
                    Tối
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <span className="panel__title">Thông báo</span>
            </div>
            <div className="panel__body">
              <div className="list-row">
                <div>
                  <div className="list-row__name">Thông báo trình duyệt</div>
                  <div className="list-row__meta">Trạng thái: {notifyLabel}</div>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => void askNotify()}
                >
                  {notify === "granted" ? "Đã bật" : "Cho phép"}
                </button>
              </div>
              <p className="meta" style={{ marginTop: 12, marginBottom: 0 }}>
                Quản lý quy tắc thông báo tại{" "}
                <Link to="/alerts" className="footer-link">
                  Trang cảnh báo →
                </Link>
              </p>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <span className="panel__title">Ứng dụng</span>
            </div>
            <div className="panel__body">
              <div className="list-row">
                <div>
                  <div className="list-row__name">Cài đặt màn hình chính</div>
                  <div className="list-row__meta">
                    {installed
                      ? "Đã cài đặt chế độ ứng dụng"
                      : "Thêm vào màn hình chính để mở nhanh như ứng dụng gốc"}
                  </div>
                </div>
                {!installed && installEvt && (
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => void install()}>
                    Cài đặt
                  </button>
                )}
              </div>
              <div className="list-row">
                <div>
                  <div className="list-row__name">Phiên bản</div>
                  <div className="list-row__meta">Aurum Terminal 1.1.0</div>
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <span className="panel__title">Bảo mật API</span>
              <span className="meta">{token ? "Đã cấu hình" : "Chưa đặt"}</span>
            </div>
            <div className="panel__body">
              <p className="meta" style={{ marginTop: 0, lineHeight: 1.6 }}>
                Nếu server bật biến <span className="mono">GOLD_API_TOKEN</span>, nhập token bên dưới
                để gửi kèm header <span className="mono">X-Api-Token</span> khi thao tác cảnh báo.
              </p>
              <div className="token-row">
                <label className="field" style={{ flex: 1, marginBottom: 0 }}>
                  <span>API token</span>
                  <input
                    type="password"
                    value={token}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Nhập GOLD_API_TOKEN nếu cần"
                    onChange={(e) => setToken(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveToken();
                    }}
                  />
                </label>
                <div className="list-row__actions">
                  <button type="button" className="btn btn--primary btn--sm" onClick={saveToken}>
                    {tokenSaved ? "Đã lưu" : "Lưu"}
                  </button>
                  {token && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => {
                        setApiToken("");
                        setToken("");
                      }}
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
