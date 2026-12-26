import { Route, Routes } from "react-router-dom";
import BackToTop from "./components/BackToTop";
import Footer from "./components/Footer";
import Header from "./components/Header";
import Toasts from "./components/Toasts";
import Alerts from "./pages/Alerts";
import ChartPage from "./pages/ChartPage";
import Detail from "./pages/Detail";
import { FuelPage, FxPage, MarketPage, SilverPage } from "./pages/ExtrasPages";
import Home from "./pages/Home";
import News from "./pages/News";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <div className="app">
      <Header />
      <main className="app__main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/silver" element={<SilverPage />} />
          <Route path="/fuel" element={<FuelPage />} />
          <Route path="/fx" element={<FxPage />} />
          <Route path="/market" element={<MarketPage />} />
          <Route path="/detail/:ref" element={<Detail />} />
          <Route path="/chart" element={<ChartPage />} />
          <Route path="/news" element={<News />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <BackToTop />
      <Toasts />
    </div>
  );
}
