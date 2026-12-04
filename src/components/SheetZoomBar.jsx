import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Scan, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Automatically computes CSS zoom factor so the table fits 100% horizontally inside its container
 * just like Excel's Fit-to-Screen / Zoom slider.
 */
export function useSheetZoom(containerRef, tableRef, deps = []) {
  const [fitMode, setFitMode] = useState(true);
  const [manualZoom, setManualZoom] = useState(1);
  const [computedFitZoom, setComputedFitZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const recalc = () => {
      const container = containerRef.current;
      const table = tableRef.current;
      if (!container || !table) return;
      const availW = container.clientWidth - 4;
      // Measure unzoomed table width accurately
      const prevZoom = table.style.zoom;
      table.style.zoom = '1';
      const naturalW = table.scrollWidth;
      table.style.zoom = prevZoom;

      if (availW > 0 && naturalW > 0) {
        const ratio = availW / naturalW;
        // Never zoom above 1.05 in auto-fit, allow scaling down cleanly for wide Co Huu sheets
        const clamped = Math.max(0.38, Math.min(1.05, Math.floor(ratio * 100) / 100));
        setComputedFitZoom(clamped);
      }
    };

    const raf = requestAnimationFrame(recalc);
    const ro = new ResizeObserver(() => requestAnimationFrame(recalc));
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', recalc);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', recalc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen, ...deps]);

  // ESC exits fullscreen cleanly
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const effectiveZoom = fitMode ? computedFitZoom : manualZoom;

  const zoomIn = () => {
    setFitMode(false);
    setManualZoom((z) => Math.min(1.3, Math.round((effectiveZoom + 0.08) * 100) / 100));
  };

  const zoomOut = () => {
    setFitMode(false);
    setManualZoom((z) => Math.max(0.45, Math.round((effectiveZoom - 0.08) * 100) / 100));
  };

  const setExactZoom = (val) => {
    setFitMode(false);
    setManualZoom(val);
  };

  const toggleFit = () => {
    if (fitMode) {
      setFitMode(false);
      setManualZoom(1);
    } else {
      setFitMode(true);
    }
  };

  return {
    fitMode,
    effectiveZoom,
    isFullscreen,
    setIsFullscreen,
    toggleFit,
    zoomIn,
    zoomOut,
    setExactZoom,
  };
}

export function SheetZoomControls({
  fitMode,
  effectiveZoom,
  isFullscreen,
  onToggleFit,
  onZoomIn,
  onZoomOut,
  onSetZoom,
  onToggleFullscreen,
}) {
  const pct = Math.round(effectiveZoom * 100);
  return (
    <div className="no-print inline-flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5 text-xs">
      <button
        type="button"
        onClick={onToggleFit}
        title="Tự động co dãn vừa khít toàn bộ chiều ngang màn hình (không cần kéo ngang)"
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold transition cursor-pointer ${
          fitMode
            ? 'bg-indigo-600 text-white shadow-2xs'
            : 'text-slate-700 hover:bg-white'
        }`}
      >
        <Scan className="w-3.5 h-3.5" />
        Vừa màn hình
      </button>

      <div className="h-4 w-px bg-slate-300 mx-0.5" />

      <button
        type="button"
        onClick={onZoomOut}
        title="Thu nhỏ (-8%)"
        className="p-1 rounded hover:bg-white text-slate-700 cursor-pointer"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={() => onSetZoom(1)}
        title="Đặt lại 100%"
        className="px-1.5 py-0.5 rounded hover:bg-white font-mono font-bold text-[11px] text-slate-800 min-w-[42px] text-center cursor-pointer"
      >
        {pct}%
      </button>

      <button
        type="button"
        onClick={onZoomIn}
        title="Phóng to (+8%)"
        className="p-1 rounded hover:bg-white text-slate-700 cursor-pointer"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>

      <div className="h-4 w-px bg-slate-300 mx-0.5" />

      <button
        type="button"
        onClick={onToggleFullscreen}
        title={isFullscreen ? 'Thu gọn khỏi toàn màn hình (ESC)' : 'Mở rộng bảng toàn màn hình như Excel'}
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold transition cursor-pointer ${
          isFullscreen
            ? 'bg-slate-800 text-white'
            : 'text-slate-700 hover:bg-white'
        }`}
      >
        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}</span>
      </button>
    </div>
  );
}
