import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { FileText, Loader2 } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * Renders one PDF page into a <canvas> with pdf.js instead of the browser's
 * native PDF plugin. Why this matters for DRM:
 *   - The native viewer is a separate plugin frame: once clicked it swallows
 *     every keyboard event, so the page could never see capture shortcuts.
 *     A canvas keeps focus in our document.
 *   - The native viewer has its own print / save / text-copy paths.
 *   - The watermark is burned into the canvas pixels, so it survives any
 *     screenshot that still gets through and cannot be removed via DevTools CSS.
 */
export default function SecurePdfCanvas({
  url,
  httpHeaders,
  errorMessage,
  page,
  zoom,
  watermarkLines,
  burnWatermark,
  onNumPages,
  onContextMenu,
}) {
  const scrollerRef = useRef(null);
  const canvasRef = useRef(null);
  const pdfRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [width, setWidth] = useState(0);

  // Load the document (url null → still waiting for a viewing token, or blocked)
  const headerKey = JSON.stringify(httpHeaders || {});
  useEffect(() => {
    let cancelled = false;
    setStatus(errorMessage ? 'error' : 'loading');
    if (!url) return undefined;
    const task = pdfjsLib.getDocument({ url, httpHeaders, withCredentials: false });
    task.promise
      .then((pdf) => {
        if (cancelled) return;
        pdfRef.current = pdf;
        onNumPages?.(pdf.numPages);
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      task.destroy();
      pdfRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, headerKey, errorMessage]);

  // Track available width so the page fits the viewer
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Render the current page (+ burned-in watermark)
  useEffect(() => {
    const pdf = pdfRef.current;
    const canvas = canvasRef.current;
    if (status !== 'ready' || !pdf || !canvas || !width) return;
    let cancelled = false;

    (async () => {
      const pdfPage = await pdf.getPage(Math.min(Math.max(1, page), pdf.numPages));
      if (cancelled) return;

      const base = pdfPage.getViewport({ scale: 1 });
      const cssScale = ((width - 32) / base.width) * (zoom / 100);
      const dpr = window.devicePixelRatio || 1;
      const viewport = pdfPage.getViewport({ scale: cssScale * dpr });

      // Render off-screen first, then blit — avoids showing a half-drawn page
      const off = document.createElement('canvas');
      off.width = Math.floor(viewport.width);
      off.height = Math.floor(viewport.height);
      const offCtx = off.getContext('2d');

      renderTaskRef.current?.cancel();
      const task = pdfPage.render({ canvasContext: offCtx, viewport });
      renderTaskRef.current = task;
      try {
        await task.promise;
      } catch {
        return; // cancelled by a newer render
      }
      if (cancelled) return;

      if (burnWatermark) drawWatermark(offCtx, off.width, off.height, dpr, watermarkLines);

      canvas.width = off.width;
      canvas.height = off.height;
      canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
      canvas.getContext('2d').drawImage(off, 0, 0);
    })();

    return () => {
      cancelled = true;
    };
  }, [status, page, zoom, width, burnWatermark, watermarkLines]);

  return (
    <div
      ref={scrollerRef}
      className="w-full h-full overflow-auto flex justify-center p-4"
      onContextMenu={onContextMenu}
      onDragStart={(e) => e.preventDefault()}
    >
      {status === 'loading' && (
        <div className="self-center flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading secure document…
        </div>
      )}
      {status === 'error' && (
        <div className="self-center flex flex-col items-center text-center space-y-2">
          <FileText className="h-10 w-10 text-slate-500" />
          <p className="text-xs text-slate-400">{errorMessage || 'This document could not be loaded.'}</p>
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={`shadow-2xl bg-white self-start ${status === 'ready' ? '' : 'hidden'}`}
        draggable={false}
      />
    </div>
  );
}

function drawWatermark(ctx, w, h, dpr, lines) {
  const text = lines.filter(Boolean).join('  •  ');
  if (!text) return;
  ctx.save();
  const fontPx = 14 * dpr;
  ctx.font = `600 ${fontPx}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.13)';
  ctx.textBaseline = 'middle';
  ctx.translate(w / 2, h / 2);
  ctx.rotate((-30 * Math.PI) / 180);
  const stepX = ctx.measureText(text).width + 80 * dpr;
  const stepY = 90 * dpr;
  const reach = Math.hypot(w, h);
  let row = 0;
  for (let y = -reach; y < reach; y += stepY, row++) {
    const offset = row % 2 ? stepX / 2 : 0;
    for (let x = -reach - offset; x < reach; x += stepX) ctx.fillText(text, x, y);
  }
  ctx.restore();
}
