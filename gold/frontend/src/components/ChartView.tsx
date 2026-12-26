import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { ColorType, createChart, CrosshairMode, LineStyle } from "lightweight-charts";
import type { AutoscaleInfo, IChartApi, ISeriesApi } from "lightweight-charts";
import { useTheme } from "../lib/useTheme";

export interface ChartPoint {
  time: number | string;
  value: number;
}

interface Props {
  points: ChartPoint[];
  /** Vẽ thêm đường thứ hai (vd. giá bán) */
  secondary?: ChartPoint[];
  height?: number;
  positive?: boolean;
  /** Đơn vị giá để định dạng trục (VND → 140,5 tr, USD → 4.183,00) */
  unit?: string;
  /** Đổi giá trị này (vd. đổi mã/khoảng thời gian) thì mới fit lại chart */
  fitKey?: string;
}

const GOLD_LINE = { light: "#9A7012", dark: "#D4AE48" };
const GOLD_TOP = { light: "rgba(154, 112, 18, 0.14)", dark: "rgba(212, 174, 72, 0.16)" };
const GOLD_BOTTOM = { light: "rgba(154, 112, 18, 0.0)", dark: "rgba(212, 174, 72, 0.0)" };
const SEC_LINE = { light: "#8C94A3", dark: "#636D80" };
const TEXT = { light: "#525A69", dark: "#9AA3B5" };
const GRID = { light: "#ECEEF2", dark: "#1D222D" };
const CROSS = { light: "#9BA3B2", dark: "#4A5264" };
const CROSS_BG = { light: "#111318", dark: "#222734" };
const SCALE = { light: "#E2E5EB", dark: "#222734" };

export default function ChartView({
  points,
  secondary,
  height = 300,
  positive = true,
  unit,
  fitKey,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainRef = useRef<ISeriesApi<"Area"> | null>(null);
  const secRef = useRef<ISeriesApi<"Line"> | null>(null);
  const { theme } = useTheme();
  const isLight = theme === "light";
  const fitRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const priceFormat =
      unit === "USD"
        ? ({ type: "price", precision: 2, minMove: 0.01 } as const)
        : ({ type: "price", precision: 0, minMove: 1000 } as const);
    const priceFormatter = (p: number) =>
      unit === "USD"
        ? p.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : `${(p / 1_000_000).toFixed(1).replace(".", ",")} tr`;
    const minRange = unit === "USD" ? 2 : 400_000;
    const autoscaleInfoProvider = (original: () => AutoscaleInfo | null): AutoscaleInfo | null => {
      const res = original();
      const range = res?.priceRange;
      if (!range) return res;
      if (range.maxValue - range.minValue >= minRange) return res;
      const mid = (range.maxValue + range.minValue) / 2;
      return {
        ...res,
        priceRange: { minValue: mid - minRange / 2, maxValue: mid + minRange / 2 },
      };
    };
    const chart = createChart(el, {
      height,
      localization: { priceFormatter },
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: isLight ? TEXT.light : TEXT.dark,
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isLight ? GRID.light : GRID.dark },
        horzLines: { color: isLight ? GRID.light : GRID.dark },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: isLight ? CROSS.light : CROSS.dark,
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: isLight ? CROSS_BG.light : CROSS_BG.dark,
        },
        horzLine: {
          color: isLight ? CROSS.light : CROSS.dark,
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: isLight ? CROSS_BG.light : CROSS_BG.dark,
        },
      },
      rightPriceScale: { borderColor: isLight ? SCALE.light : SCALE.dark },
      timeScale: {
        borderColor: isLight ? SCALE.light : SCALE.dark,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: false,
      handleScale: false,
    });
    chartRef.current = chart;

    const lineColor = isLight ? GOLD_LINE.light : GOLD_LINE.dark;
    mainRef.current = chart.addAreaSeries({
      priceFormat,
      lineColor,
      topColor: isLight ? GOLD_TOP.light : GOLD_TOP.dark,
      bottomColor: isLight ? GOLD_BOTTOM.light : GOLD_BOTTOM.dark,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerBorderColor: lineColor,
      crosshairMarkerBackgroundColor: lineColor,
      autoscaleInfoProvider,
    });
    if (secondary) {
      secRef.current = chart.addLineSeries({
        priceFormat,
        color: isLight ? SEC_LINE.light : SEC_LINE.dark,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
    }

    const ro = new ResizeObserver(() => {
      chart.applyOptions({
        width: el.clientWidth,
        height: el.clientHeight || height,
      });
      chart.timeScale().fitContent();
    });
    ro.observe(el);
    fitRef.current = undefined;
    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      mainRef.current = null;
      secRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, Boolean(secondary), unit, positive]);

  useEffect(() => {
    if (!chartRef.current) return;
    const isLight = theme === "light";
    chartRef.current.applyOptions({
      layout: { textColor: isLight ? TEXT.light : TEXT.dark },
      grid: {
        vertLines: { color: isLight ? GRID.light : GRID.dark },
        horzLines: { color: isLight ? GRID.light : GRID.dark },
      },
      crosshair: {
        vertLine: {
          color: isLight ? CROSS.light : CROSS.dark,
          labelBackgroundColor: isLight ? CROSS_BG.light : CROSS_BG.dark,
        },
        horzLine: {
          color: isLight ? CROSS.light : CROSS.dark,
          labelBackgroundColor: isLight ? CROSS_BG.light : CROSS_BG.dark,
        },
      },
      rightPriceScale: { borderColor: isLight ? SCALE.light : SCALE.dark },
      timeScale: { borderColor: isLight ? SCALE.light : SCALE.dark },
    });
    const lineColor = isLight ? GOLD_LINE.light : GOLD_LINE.dark;
    mainRef.current?.applyOptions({
      lineColor,
      topColor: isLight ? GOLD_TOP.light : GOLD_TOP.dark,
      bottomColor: isLight ? GOLD_BOTTOM.light : GOLD_BOTTOM.dark,
      crosshairMarkerBorderColor: lineColor,
      crosshairMarkerBackgroundColor: lineColor,
    });
    secRef.current?.applyOptions({ color: isLight ? SEC_LINE.light : SEC_LINE.dark });
  }, [theme]);

  useEffect(() => {
    if (!mainRef.current) return;
    const tzShift = -new Date().getTimezoneOffset() * 60;
    const toTime = (t: number | string) => (typeof t === "number" ? t + tzShift : t);
    const data = points.map((p) => ({ time: toTime(p.time) as never, value: p.value }));
    if (data.length) {
      mainRef.current.setData(data);
      const shouldFit = fitRef.current !== fitKey;
      fitRef.current = fitKey;
      if (shouldFit) chartRef.current?.timeScale().fitContent();
    }
    if (secRef.current && secondary) {
      secRef.current.setData(
        secondary.map((p) => ({ time: toTime(p.time) as never, value: p.value })),
      );
    }
  }, [points, secondary, fitKey]);

  return (
    <div
      ref={boxRef}
      className="chart-box"
      style={{ "--chart-h": `${height}px` } as CSSProperties}
    />
  );
}
