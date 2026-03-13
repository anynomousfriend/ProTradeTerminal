"use client";

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { createChart, CrosshairMode, IChartApi, ISeriesApi, LineData, CandlestickData, HistogramData, ColorType } from 'lightweight-charts';
import { 
  ActivityIcon, 
  TrendingUpIcon, 
  SettingsIcon, 
  MousePointerIcon, 
  PencilIcon, 
  MagnetIcon, 
  TrashIcon,
  SquareIcon,
  CircleIcon,
} from './icons';
import { rest } from '@/lib/api';
import { calculateSMA, DataPoint } from '@/lib/chartUtils';

export default function TradingTerminal() {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [activeTool, setActiveTool] = useState('cursor');
  const [isMagnetActive, setIsMagnetActive] = useState(false);
  const [showSMA, setShowSMA] = useState(true);
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [isLoadingData, setIsLoadingData] = useState(false);
  
  // Chart Instances
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  
  // Logic Refs
  const activeToolRef = useRef(activeTool);
  const isDrawingRef = useRef(false);
  const currentLineRef = useRef<ISeriesApi<"Line"> | null>(null);
  const drawingStartPointRef = useRef<{ time: number; value: number } | null>(null);
  const allDrawingsRef = useRef<ISeriesApi<"Line">[]>([]);
  const isMagnetActiveRef = useRef(isMagnetActive);
  const selectedTickerRef = useRef(selectedTicker);

  // Canvas shape overlay refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  type ShapePoint = { time: number; price: number }; // stored in chart-space
  type RectShape  = { kind: 'rect';   p1: ShapePoint; p2: ShapePoint };
  type EllipseShape = { kind: 'ellipse'; center: ShapePoint; rx: number; ry: number }; // rx/ry in px at draw time; re-derived on redraw
  // We store ellipses as two points (center + edge) in chart-space so they re-scale correctly
  type EllipseShape2 = { kind: 'ellipse'; p1: ShapePoint; p2: ShapePoint };
  type CanvasShape = RectShape | EllipseShape2;

  const canvasShapesRef = useRef<CanvasShape[]>([]);
  const shapeStartPointRef = useRef<{ x: number; y: number; time: number; price: number } | null>(null);

  // Animation Refs
  const lastDataRef = useRef<DataPoint | null>(null);
  const rollingClosesRef = useRef<number[]>([]);
  const liveAnimationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    activeToolRef.current = activeTool;
    isMagnetActiveRef.current = isMagnetActive;
    selectedTickerRef.current = selectedTicker;
  }, [activeTool, isMagnetActive, selectedTicker]);

  // Initial Chart Setup
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: { 
        background: { type: ColorType.Solid, color: '#000000' }, 
        textColor: '#d1d4dc' 
      },
      grid: { 
        vertLines: { color: 'rgba(255, 255, 255, 0.08)' }, 
        horzLines: { color: 'rgba(255, 255, 255, 0.08)' } 
      },
      crosshair: { 
        mode: CrosshairMode.Normal,
        vertLine: { color: '#758696', width: 1, style: 3 },
        horzLine: { color: '#758696', width: 1, style: 3 },
      },
      rightPriceScale: { borderColor: '#1f1f1f', autoScale: true },
      timeScale: { borderColor: '#1f1f1f', timeVisible: true },
    });
    chartRef.current = chart;

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#26a69a', downColor: '#ef5350', borderVisible: false,
      wickUpColor: '#26a69a', wickDownColor: '#ef5350',
    });
    candleSeriesRef.current = candleSeries;

    const volumeSeries = chart.addHistogramSeries({
      color: '#26a69a', priceFormat: { type: 'volume' }, priceScaleId: '',
    });
    chart.priceScale('').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    volumeSeriesRef.current = volumeSeries;

    const smaSeries = chart.addLineSeries({ 
      color: '#e5e7eb', // Bright chrome/silver line
      lineWidth: 2, 
      priceLineVisible: false, 
      crosshairMarkerVisible: false 
    });
    smaSeriesRef.current = smaSeries;

    // Normalize a lightweight-charts Time value (number | BusinessDay) to a number for comparison
    const timeToNumber = (t: any): number => {
      if (typeof t === 'number') return t;
      // BusinessDay: { year, month, day } — convert to a comparable integer YYYYMMDD
      return t.year * 10000 + t.month * 100 + t.day;
    };

    let lastPoint = { x: -1, y: -1 };
    let frameId: number | null = null;

    // Crosshair / Tooltip Logic
    const crosshairMoveHandler = (param: any) => {
      const tooltip = tooltipRef.current;
      if (!tooltip || !param.point) {
        if (tooltip) tooltip.style.display = 'none';
        return;
      }

      if (param.point.x === lastPoint.x && param.point.y === lastPoint.y) return;
      lastPoint = { x: param.point.x, y: param.point.y };

      if (!param.time || param.point.x < 0 || param.point.y < 0) {
        tooltip.style.display = 'none';
        return;
      }

      const candleData = param.seriesData.get(candleSeries);
      const volData = param.seriesData.get(volumeSeries);
      
      if (candleData) {
        tooltip.style.display = 'block';
        tooltip.innerHTML = `
          <div style="font-weight: bold; color: white; margin-bottom: 6px; font-size: 13px;">${selectedTickerRef.current}</div>
          <div style="font-size: 12px; display: flex; flex-direction: column; gap: 3px;">
            <div style="display: flex; justify-content: space-between; gap: 15px;">
                <span style="color: #787b86">O</span> <span style="font-family: monospace;">${candleData.open.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; gap: 15px;">
                <span style="color: #787b86">H</span> <span style="font-family: monospace;">${candleData.high.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; gap: 15px;">
                <span style="color: #787b86">L</span> <span style="font-family: monospace;">${candleData.low.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; gap: 15px;">
                <span style="color: #787b86">C</span> <span style="font-family: monospace; color: ${candleData.close >= candleData.open ? '#26a69a' : '#ef5350'}">${candleData.close.toFixed(2)}</span>
            </div>
          </div>
          <div style="font-size: 11px; color: #787b86; margin-top: 6px; border-top: 1px solid #333; padding-top: 6px;">
            Vol: ${volData ? (volData.value / 1000000).toFixed(2) : '0'}M
          </div>
        `;
        const tooltipWidth = 150;
        const xPos = param.point.x + 15;
        const finalX = (chartContainerRef.current && (xPos + tooltipWidth > chartContainerRef.current.clientWidth)) 
          ? param.point.x - tooltipWidth - 15 
          : xPos;
        tooltip.style.left = finalX + 'px';
        tooltip.style.top = param.point.y + 15 + 'px';
      }

      if (activeToolRef.current === 'trendline' && isDrawingRef.current && currentLineRef.current) {
        if (frameId) cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(() => {
          if (!currentLineRef.current || !isDrawingRef.current) return;
          
          let price = candleSeries.coordinateToPrice(param.point.y);
          if (price === null) return;

          if (isMagnetActiveRef.current && candleData) {
            const vals = [candleData.open, candleData.high, candleData.low, candleData.close];
            price = vals.reduce((a: number, b: number) => Math.abs(b - price!) < Math.abs(a - price!) ? b : a);
          }

          if (drawingStartPointRef.current && price !== null) {
            // Prevent duplicate time values which lightweight-charts rejects.
            // Use timeToNumber to correctly handle both Unix timestamps and BusinessDay objects.
            if (timeToNumber(drawingStartPointRef.current.time) === timeToNumber(param.time)) {
              return;
            }
            const data = [drawingStartPointRef.current, { time: param.time, value: price }].sort((a, b) => timeToNumber(a.time) - timeToNumber(b.time));
            currentLineRef.current.setData(data as any);
          }
        });
      }
    };

    chart.subscribeCrosshairMove(crosshairMoveHandler);

    const clickHandler = (param: any) => {
      if (activeToolRef.current !== 'trendline' || !param.time || !param.point) return;

      let price = candleSeries.coordinateToPrice(param.point.y);
      if (price === null) return;
      
      const candleData = param.seriesData.get(candleSeries);
      if (isMagnetActiveRef.current && candleData) {
        const vals = [candleData.open, candleData.high, candleData.low, candleData.close];
        price = vals.reduce((a: number, b: number) => Math.abs(b - price!) < Math.abs(a - price!) ? b : a);
      }

      if (!isDrawingRef.current) {
        isDrawingRef.current = true;
        drawingStartPointRef.current = { time: param.time, value: price as number };
        currentLineRef.current = chart.addLineSeries({ 
          color: '#f6ad55', 
          lineWidth: 2, 
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false 
        });
      } else {
        isDrawingRef.current = false;
        if (currentLineRef.current) allDrawingsRef.current.push(currentLineRef.current);
        currentLineRef.current = null;
        drawingStartPointRef.current = null;
        setActiveTool('cursor');
      }
    };

    chart.subscribeClick(clickHandler);

    // ── Canvas shape helpers ──────────────────────────────────────────────────

    const redrawCanvas = (previewShape?: CanvasShape) => {
      const canvas = canvasRef.current;
      const container = chartContainerRef.current;
      if (!canvas || !container) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const timeScale = chart.timeScale();

      // Helper: convert stored chart-space coords back to pixel coords
      const toPixel = (sp: { time: number; price: number }) => {
        const x = timeScale.logicalToCoordinate(sp.time as any);
        const y = candleSeries.priceToCoordinate(sp.price);
        return { x, y };
      };

      const drawRect = (p1: { time: number; price: number }, p2: { time: number; price: number }) => {
        const a = toPixel(p1);
        const b = toPixel(p2);
        if (a.x === null || a.y === null || b.x === null || b.y === null) return;
        ctx.strokeStyle = '#f6ad55';
        ctx.fillStyle = 'rgba(246,173,85,0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(
          Math.min(a.x, b.x), Math.min(a.y, b.y),
          Math.abs(b.x - a.x), Math.abs(b.y - a.y),
          3
        );
        ctx.fill();
        ctx.stroke();
      };

      const drawEllipse = (p1: { time: number; price: number }, p2: { time: number; price: number }) => {
        const a = toPixel(p1);
        const b = toPixel(p2);
        if (a.x === null || a.y === null || b.x === null || b.y === null) return;
        const rx = Math.abs(b.x - a.x);
        const ry = Math.abs(b.y - a.y);
        if (rx < 1 || ry < 1) return;
        ctx.strokeStyle = '#a78bfa';
        ctx.fillStyle = 'rgba(167,139,250,0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(a.x, a.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };

      // Draw committed shapes
      for (const shape of canvasShapesRef.current) {
        if (shape.kind === 'rect') drawRect(shape.p1, shape.p2);
        else drawEllipse(shape.p1, shape.p2);
      }

      // Draw in-progress preview shape
      if (previewShape) {
        if (previewShape.kind === 'rect') drawRect(previewShape.p1, previewShape.p2);
        else drawEllipse(previewShape.p1, previewShape.p2);
      }
    };

    // Re-draw whenever the chart scrolls / zooms
    const onVisibleRangeChange = () => redrawCanvas();
    chart.timeScale().subscribeVisibleTimeRangeChange(onVisibleRangeChange);

    const handleResize = () => {
        if (chartContainerRef.current && chartRef.current) {
            const w = chartContainerRef.current.clientWidth;
            const h = chartContainerRef.current.clientHeight;
            chartRef.current.applyOptions({ width: w, height: h });
            if (canvasRef.current) {
              canvasRef.current.width = w;
              canvasRef.current.height = h;
            }
            redrawCanvas();
        }
    };
    window.addEventListener('resize', handleResize);
    // Initial resize to fit container
    handleResize();
    
    return () => { 
        window.removeEventListener('resize', handleResize); 
        if (frameId) cancelAnimationFrame(frameId);
        chart.timeScale().unsubscribeVisibleTimeRangeChange(onVisibleRangeChange);
        if (chartRef.current) {
            chartRef.current.unsubscribeCrosshairMove(crosshairMoveHandler);
            chartRef.current.unsubscribeClick(clickHandler);
            chartRef.current.remove(); 
            chartRef.current = null;
        }
    };
  }, []);

  // Canvas mouse handlers for rectangle & ellipse tools
  const canvasMouseMoveHandler = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    const tool = activeTool;
    if ((tool !== 'rectangle' && tool !== 'ellipse') || !shapeStartPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas || !candleSeriesRef.current || !chartRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const price = candleSeriesRef.current.coordinateToPrice(my);
    
    // Fallback logic for when the cursor is over an empty area (future timeline)
    let timeNumber: number;
    const logical = chartRef.current.timeScale().coordinateToLogical(mx);
    if (logical !== null) {
        timeNumber = logical; // We'll store logical index directly if time fails
    } else {
        return;
    }
    if (price === null) { return; }

    const p1 = { time: shapeStartPointRef.current.time, price: shapeStartPointRef.current.price };
    const p2 = { time: timeNumber, price };

    const preview: CanvasShape = tool === 'rectangle'
      ? { kind: 'rect', p1, p2 }
      : { kind: 'ellipse', p1, p2 };
    
    // Quick redraw inline for preview
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const toPixel = (sp: { time: number; price: number }) => {
      const x = chartRef.current!.timeScale().logicalToCoordinate(sp.time as any);
      const y = candleSeriesRef.current!.priceToCoordinate(sp.price);
      return { x, y };
    };

    const drawRect = (p1: { time: number; price: number }, p2: { time: number; price: number }) => {
      const a = toPixel(p1);
      const b = toPixel(p2);
      if (a.x === null || a.y === null || b.x === null || b.y === null) return;
      ctx.strokeStyle = '#f6ad55';
      ctx.fillStyle = 'rgba(246,173,85,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(
        Math.min(a.x, b.x), Math.min(a.y, b.y),
        Math.abs(b.x - a.x), Math.abs(b.y - a.y),
        3
      );
      ctx.fill();
      ctx.stroke();
    };

    const drawEllipse = (p1: { time: number; price: number }, p2: { time: number; price: number }) => {
      const a = toPixel(p1);
      const b = toPixel(p2);
      if (a.x === null || a.y === null || b.x === null || b.y === null) return;
      const rx = Math.abs(b.x - a.x);
      const ry = Math.abs(b.y - a.y);
      if (rx < 1 || ry < 1) return;
      ctx.strokeStyle = '#a78bfa';
      ctx.fillStyle = 'rgba(167,139,250,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    for (const shape of canvasShapesRef.current) {
      if (shape.kind === 'rect') drawRect(shape.p1, shape.p2);
      else drawEllipse(shape.p1, shape.p2);
    }
    
    if (preview.kind === 'rect') drawRect(preview.p1, preview.p2);
    else drawEllipse(preview.p1, preview.p2);
  };

  const canvasClickHandler = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // We prevent default so lightweight-charts doesn't handle the click if it somehow propagates
    e.stopPropagation();
    const tool = activeTool;
    if (tool !== 'rectangle' && tool !== 'ellipse') return;
    const canvas = canvasRef.current;
    if (!canvas || !candleSeriesRef.current || !chartRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const price = candleSeriesRef.current.coordinateToPrice(my);
    
    let timeNumber: number;
    const logical = chartRef.current.timeScale().coordinateToLogical(mx);
    if (logical !== null) {
        timeNumber = logical;
    } else {
        console.warn('Click out of bounds');
        return;
    }
    if (price === null) return;

    if (!shapeStartPointRef.current) {
      // First click — record start
      shapeStartPointRef.current = { x: mx, y: my, time: timeNumber, price };
    } else {
      // Second click — commit shape
      const p1 = { time: shapeStartPointRef.current.time, price: shapeStartPointRef.current.price };
      const p2 = { time: timeNumber, price };
      const shape: CanvasShape = tool === 'rectangle'
        ? { kind: 'rect', p1, p2 }
        : { kind: 'ellipse', p1, p2 };
      canvasShapesRef.current.push(shape);
      shapeStartPointRef.current = null;
      
      // Force a re-render of canvas shapes by tricking the resize handler or manually calling
      canvasMouseMoveHandler(e); // redraws with the new shape array
      setActiveTool('cursor');
    }
  };

  // Data Fetching & Animation Logic
  useEffect(() => {
    if (!candleSeriesRef.current || !chartRef.current) return;

    let isEffectMounted = true;

    const loadData = async () => {
      setIsLoadingData(true);
      if (liveAnimationIntervalRef.current) clearInterval(liveAnimationIntervalRef.current);

      try {
        const data = await rest.stocks.aggregates(selectedTicker, 1, "day", "2024-01-01", "2024-06-01");
        if (!isEffectMounted || !candleSeriesRef.current) return;

        // Map DataPoint to format required by lightweight-charts
        const candlestickData: CandlestickData[] = data.map(d => ({
          time: d.time as any,
          open: d.open,
          high: d.high,
          low: d.low,
          close: d.close,
        }));
        
        candleSeriesRef.current.setData(candlestickData);
        if (volumeSeriesRef.current) {
          volumeSeriesRef.current.setData(data.map(d => ({ time: d.time as any, value: d.value, color: d.color })));
        }
        if (smaSeriesRef.current) {
          const smaData = calculateSMA(data, 20).map(d => ({ time: d.time as any, value: d.value }));
          smaSeriesRef.current.setData(smaData);
        }
        if (chartRef.current) chartRef.current.timeScale().fitContent();

        lastDataRef.current = { ...data[data.length - 1] };
        rollingClosesRef.current = data.slice(-20).map(d => d.close);
        let tick = 0;

        liveAnimationIntervalRef.current = setInterval(() => {
          try {
            if (!lastDataRef.current || !candleSeriesRef.current || !isEffectMounted) return;

            let curr = { ...lastDataRef.current };
            tick++;
            const isNew = tick % 20 === 0;

            if (isNew) {
              curr = { 
                time: curr.time + 86400, 
                open: curr.close, 
                high: curr.close, 
                low: curr.close, 
                close: curr.close, 
                value: 0, 
                color: '' 
              };
            } else {
              const delta = (Math.random() - 0.5) * (selectedTickerRef.current === 'TSLA' ? 4 : 1.5);
              curr.close += delta;
              curr.high = Math.max(curr.high, curr.close);
              curr.low = Math.min(curr.low, curr.close);
              curr.value += Math.floor(Math.random() * 50000);
            }
            curr.color = curr.close >= curr.open ? 'rgba(38, 166, 154, 0.5)' : 'rgba(239, 83, 80, 0.5)';
            
            candleSeriesRef.current.update({
              time: curr.time as any,
              open: curr.open,
              high: curr.high,
              low: curr.low,
              close: curr.close,
            });
            
            if (volumeSeriesRef.current) {
              volumeSeriesRef.current.update({ time: curr.time as any, value: curr.value, color: curr.color });
            }
            
            if (rollingClosesRef.current.length >= 20) {
              if (isNew) { 
                  rollingClosesRef.current.shift(); 
                  rollingClosesRef.current.push(curr.close); 
              } else { 
                  rollingClosesRef.current[rollingClosesRef.current.length - 1] = curr.close; 
              }
              
              if (smaSeriesRef.current) {
                  const sma = rollingClosesRef.current.reduce((a,b) => a+b, 0) / rollingClosesRef.current.length;
                  smaSeriesRef.current.update({ time: curr.time as any, value: sma });
              }
            }
            
            lastDataRef.current = curr;
          } catch (tickErr) { }
        }, 150);

      } catch (err) { 
          console.error("Data load error:", err); 
      } finally { 
          if (isEffectMounted) setIsLoadingData(false); 
      }
    };

    loadData();

    return () => {
        isEffectMounted = false;
        if (liveAnimationIntervalRef.current) {
            clearInterval(liveAnimationIntervalRef.current);
            liveAnimationIntervalRef.current = null;
        }
    };
  }, [selectedTicker]);

  useEffect(() => {
    if (smaSeriesRef.current) smaSeriesRef.current.applyOptions({ visible: showSMA });
  }, [showSMA]);

  const clearDrawings = () => {
    if (!chartRef.current) return;
    allDrawingsRef.current.forEach(s => {
        try { chartRef.current?.removeSeries(s); } catch(e) {}
    });
    allDrawingsRef.current = [];
    canvasShapesRef.current = [];
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    setActiveTool('cursor');
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-[#000000] text-[#d1d4dc] font-sans overflow-hidden select-none">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#1f1f1f] bg-[#050505] px-4 shadow-lg z-20">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Image src="/logo.svg" alt="ProTradeTerminal Logo" width={28} height={28} />
            <span className="font-bold text-white tracking-tighter text-lg uppercase">ProTradeTerminal</span>
          </div>
          <div className="flex bg-[#000000] rounded p-1 gap-1 border border-[#1f1f1f]">
            {['AAPL', 'MSFT', 'TSLA', 'AMZN'].map(t => (
              <button 
                key={t} 
                onClick={() => setSelectedTicker(t)} 
                className={`px-4 py-1.5 text-xs font-black rounded transition-all duration-200 ${selectedTicker === t ? 'bg-gradient-to-b from-[#e5e7eb] to-[#9ca3af] text-black shadow-[0_0_15px_rgba(255,255,255,0.3)]' : 'text-[#787b86] hover:text-white hover:bg-[#111]'}`}
              >
                {t}
              </button>
            ))}
          </div>
          {!isLoadingData && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#00ffcc]/5 border border-[#00ffcc]/10 text-[10px] font-black text-[#00ffcc] tracking-widest uppercase">
                <div className="h-1.5 w-1.5 rounded-full bg-[#00ffcc] animate-pulse" />
                Live Data
            </div>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <button 
            onClick={() => setShowSMA(!showSMA)} 
            className={`px-4 py-1.5 rounded border text-xs font-bold transition-all ${showSMA ? 'border-[#d1d5db] text-[#e5e7eb] bg-[#d1d5db]/10 shadow-[0_0_10px_rgba(255,255,255,0.1)]' : 'border-[#1f1f1f] text-[#787b86] hover:border-[#333]'}`}
          >
            SMA (20)
          </button>
          <button className="p-2 text-[#787b86] hover:text-white transition-colors"><SettingsIcon className="h-5 w-5"/></button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-14 shrink-0 bg-[#050505] border-r border-[#1f1f1f] flex flex-col items-center py-4 gap-4 z-10 overflow-y-auto">
          <button 
            onClick={() => setActiveTool('cursor')} 
            className={`p-2.5 rounded-lg transition-all duration-200 ${activeTool === 'cursor' ? 'bg-[#d1d5db]/10 text-[#e5e7eb] ring-1 ring-[#d1d5db]/30 shadow-[0_0_10px_rgba(255,255,255,0.1)]' : 'text-[#787b86] hover:bg-[#111] hover:text-white'}`}
            title="Cursor"
          >
            <MousePointerIcon className="h-5 w-5"/>
          </button>
          <button 
            onClick={() => setActiveTool('trendline')} 
            className={`p-2.5 rounded-lg transition-all duration-200 ${activeTool === 'trendline' ? 'bg-orange-500/10 text-orange-500 ring-1 ring-orange-500/30' : 'text-[#787b86] hover:bg-[#111] hover:text-white'}`}
            title="Trendline"
          >
            <PencilIcon className="h-5 w-5"/>
          </button>
          <button 
            onClick={() => setActiveTool('rectangle')} 
            className={`p-2.5 rounded-lg transition-all duration-200 ${activeTool === 'rectangle' ? 'bg-orange-500/10 text-orange-500 ring-1 ring-orange-500/30' : 'text-[#787b86] hover:bg-[#111] hover:text-white'}`}
            title="Rectangle"
          >
            <SquareIcon className="h-5 w-5"/>
          </button>
          <button 
            onClick={() => setActiveTool('ellipse')} 
            className={`p-2.5 rounded-lg transition-all duration-200 ${activeTool === 'ellipse' ? 'bg-purple-500/10 text-purple-500 ring-1 ring-purple-500/30' : 'text-[#787b86] hover:bg-[#111] hover:text-white'}`}
            title="Circle"
          >
            <CircleIcon className="h-5 w-5"/>
          </button>
          <button 
            onClick={() => setIsMagnetActive(!isMagnetActive)} 
            className={`p-2.5 rounded-lg transition-all duration-200 ${isMagnetActive ? 'bg-orange-500/10 text-orange-500 ring-1 ring-orange-500/30' : 'text-[#787b86] hover:bg-[#111] hover:text-white'}`}
            title="Snap to nearest OHLC"
          >
            <MagnetIcon className="h-5 w-5"/>
          </button>
          <div className="h-px w-8 bg-[#1f1f1f] my-2" />
          <button onClick={clearDrawings} className="p-2.5 text-[#787b86] hover:text-red-500 transition-colors" title="Clear all drawings"><TrashIcon className="h-5 w-5"/></button>
        </div>
        <div className="relative flex-1 bg-[#000000]">
          <div ref={chartContainerRef} className={`absolute inset-0 ${isLoadingData ? 'opacity-30' : 'opacity-100'} transition-opacity duration-500`} />
          <canvas 
            ref={canvasRef} 
            onClick={canvasClickHandler}
            onMouseMove={canvasMouseMoveHandler}
            className={`absolute inset-0 z-40 ${activeTool === 'rectangle' || activeTool === 'ellipse' ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'}`} 
            style={{ pointerEvents: (activeTool === 'rectangle' || activeTool === 'ellipse') ? 'all' : 'none' }}
          />
          <div ref={tooltipRef} className="absolute z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border border-[#1f1f1f] p-3 rounded shadow-2xl pointer-events-none hidden min-w-[150px] border-l-4 border-l-[#d1d5db]" />
          {isLoadingData && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-3 bg-[#000000]/60 z-50">
                  <ActivityIcon className="h-10 w-10 animate-spin text-[#d1d5db]" />
                  <span className="text-[10px] font-bold tracking-[0.2em] text-[#d1d5db] uppercase animate-pulse">Syncing Aggregates</span>
              </div>
          )}
        </div>
      </div>
    </div>
  );
}
