import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLms } from '../context/LmsContext';
import {
  BookOpen,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Clock,
  Edit3,
  FileText,
  Download,
  RotateCcw,
} from 'lucide-react';

export default function ReaderView() {
  const {
    activeReaderDoc,
    activeReaderCourse,
    activeToken,
    setActiveView,
    readingProgress,
    updateProgress,
    currentUser,
    documents,
  } = useLms();

  const doc = activeReaderDoc || documents[0];
  const progress = readingProgress[doc?.id] || {
    currentPage: 1,
    totalPages: doc?.numPages || 14,
    secondsSpent: 0,
    notes: '',
  };

  // ── Permission flags from doc.settings ────────────────────────────────────
  const allowDownload        = doc?.settings?.allowDownload         ?? true;
  const allowPrint           = doc?.settings?.allowPrint            ?? true;
  const preventTextSelection = doc?.settings?.preventTextSelection  ?? false;
  const restrictScreenCapture= doc?.settings?.restrictScreenCapture ?? false;
  const watermarkEnabled     = doc?.settings?.watermark?.enabled    ?? false;
  const watermarkText        = doc?.settings?.watermark?.text       || currentUser?.name || 'User';

  // ── Component State ────────────────────────────────────────────────────────
  const [currentPage, setCurrentPage]       = useState(progress.currentPage || 1);
  const [zoomLevel, setZoomLevel]           = useState(100);
  const [isFullscreen, setIsFullscreen]     = useState(false);
  const [activeTab, setActiveTab]           = useState('notes');
  const [notesText, setNotesText]           = useState(progress.notes || '');
  const [isDrmBlurred, setIsDrmBlurred]     = useState(false);
  const [activeDwellSeconds, setActiveDwell]= useState(0);

  const readerContainerRef = useRef(null);
  // Direct ref to the PDF container — lets us blur it via DOM style instantly,
  // without waiting for a React re-render cycle (eliminates the capture time-gap).
  const pdfContainerRef = useRef(null);
  const totalPages = doc?.numPages || 14;

  // Real PDF file path served from public/documents/
  const localPdfUrl = `/documents/${doc?.filename || `${doc?.id}.pdf`}`;

  // For allowPrint:false — inject a print-block style
  useEffect(() => {
    if (!allowPrint) {
      const style = document.createElement('style');
      style.id = '__lms_no_print';
      style.textContent = '@media print { body { display:none !important; } }';
      document.head.appendChild(style);
      return () => document.head.removeChild(style);
    }
  }, [allowPrint]);

  // ── DRM: Instant Screen-Capture / Screenshot / Print prevention ───────────
  //
  // WHY direct DOM, not setState:
  //   setState is async-batched → React re-render takes ~100-300ms → screenshot
  //   can be captured in that gap. Writing directly to element.style is
  //   synchronous and takes effect in the SAME paint frame as the event, giving
  //   the attacker zero usable frames before blur is visible.
  //
  // Strategy:
  //   1. blurNow()  → instantly mutate DOM style + then set React state for overlay
  //   2. unblurNow() → clear DOM style + clear React state (called by "Resume" button)
  //   3. window.blur has a 60ms check: ignore if document still has focus
  //      (happens when user clicks into the PDF iframe — not a capture attempt)

  const blurNow = useCallback(() => {
    if (!restrictScreenCapture) return;

    // ① Synchronous DOM mutation — 0ms, happens before browser composites the frame
    const el = pdfContainerRef.current;
    if (el) {
      el.style.filter         = 'blur(30px) brightness(0.1)';
      el.style.pointerEvents  = 'none';
      el.style.userSelect     = 'none';
      el.style.transition     = 'none'; // skip transition so it's instant
    }

    // ② Overwrite clipboard immediately (PrintScreen copies to clipboard)
    try { navigator.clipboard.writeText('🔒 DRM Protected – capture blocked'); } catch (_) {}

    // ③ React state for the warning overlay (can lag, blur already applied)
    setIsDrmBlurred(true);
  }, [restrictScreenCapture]);

  const unblurNow = useCallback(() => {
    const el = pdfContainerRef.current;
    if (el) {
      el.style.filter        = '';
      el.style.pointerEvents = '';
      el.style.userSelect    = '';
      el.style.transition    = '';
    }
    setIsDrmBlurred(false);
  }, []);

  useEffect(() => {
    if (!restrictScreenCapture) return;

    const handleKeyDown = (e) => {
      let matched = false;

      // PrintScreen / Alt+PrintScreen
      if (e.key === 'PrintScreen' || e.keyCode === 44) matched = true;

      // Win+Shift+S  or  Ctrl+Shift+S  (Snipping Tool / macOS screenshot)
      if ((e.metaKey || e.ctrlKey) && e.shiftKey &&
          (e.key === 's' || e.key === 'S' || e.key === '4' || e.key === '3')) matched = true;

      // Ctrl+P  (Print dialog)
      if ((e.metaKey || e.ctrlKey) && (e.key === 'p' || e.key === 'P')) matched = true;

      if (matched) {
        e.preventDefault();   // must come first
        e.stopPropagation();
        blurNow();            // synchronous DOM blur in this same call stack
      }
    };

    // Tab hidden: covers opening Snipping Tool overlay, screen-recorder, OBS, etc.
    const handleVisibilityChange = () => {
      if (document.hidden) blurNow();
    };

    // Window loses focus: covers Alt-Tab to external capture tools.
    // Guard: if document.hasFocus() is still true the focus just moved into the
    // same-origin iframe — that is NOT a capture attempt, so skip.
    const handleWindowBlur = () => {
      // Use rAF + a micro-check: by the next animation frame the browser has
      // resolved where focus actually went.
      requestAnimationFrame(() => {
        if (!document.hasFocus()) blurNow();
      });
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [restrictScreenCapture, blurNow]);

  // ── Dwell time ────────────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveDwell((prev) => prev + 1);
      updateProgress(doc.id, {
        secondsSpent: (progress.secondsSpent || 0) + 1,
        currentPage,
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [doc.id, currentPage]);

  // ── Notes sync ────────────────────────────────────────────────────────────
  const handleNotesChange = (text) => {
    setNotesText(text);
    updateProgress(doc.id, { notes: text });
  };

  // ── Page navigation ───────────────────────────────────────────────────────
  const handlePageChange = (newPage) => {
    const valid = Math.max(1, Math.min(newPage, totalPages));
    setCurrentPage(valid);
    updateProgress(doc.id, { currentPage: valid });
  };

  // ── Fullscreen ────────────────────────────────────────────────────────────
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      readerContainerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  // ── Build PDF src with optional toolbar suppression ───────────────────────
  // Chrome/Edge: #toolbar=0 hides native PDF toolbar (download/print buttons)
  // Always include page + zoom; append toolbar=0 when permissions block it
  const toolbarParam = (!allowDownload || !allowPrint) ? '&toolbar=0&navpanes=0' : '';
  const pdfSrc = `${localPdfUrl}#page=${currentPage}&zoom=${zoomLevel}${toolbarParam}`;

  return (
    <div
      ref={readerContainerRef}
      className={`flex flex-col h-[calc(100vh-6rem)] max-w-7xl mx-auto rounded-3xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''
      }`}
      style={preventTextSelection ? { userSelect: 'none', WebkitUserSelect: 'none' } : {}}
    >
      {/* ── Top Header ────────────────────────────────────────────────────── */}
      <div className="h-14 border-b border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-3 shrink-0">
        {/* Back + Title */}
        <div className="flex items-center gap-3 overflow-hidden">
          <button
            onClick={() => setActiveView('library')}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="Return to Library"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="overflow-hidden">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-white truncate max-w-xs sm:max-w-md">
                {doc?.title}
              </span>
              {!doc?.isPublic && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0 flex items-center gap-1">
                  <Lock className="h-2.5 w-2.5" />
                  DRM Protected
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-400">
              Course: {activeReaderCourse ? activeReaderCourse.code : 'LMS Resource'}
              {activeToken && (
                <span className="ml-2 font-mono text-emerald-400">Token Active</span>
              )}
            </div>
          </div>
        </div>

        {/* Page Controls */}
        <div className="flex items-center gap-1.5 bg-slate-800/80 p-0.5 rounded-xl border border-slate-700/60">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-xs text-slate-300 px-1">
            <span className="font-bold text-white">{currentPage}</span>
            <span className="text-slate-500"> / </span>
            {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-xl border border-slate-700/60">
            <button
              onClick={() => setZoomLevel((z) => Math.max(75, z - 15))}
              className="p-1 text-slate-400 hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[10px] text-slate-300 w-9 text-center">
              {zoomLevel}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(175, z + 15))}
              className="p-1 text-slate-400 hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Download — only shown if permitted */}
          {allowDownload && (
            <a
              href={localPdfUrl}
              download
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              title="Download PDF"
            >
              <Download className="h-4 w-4" />
            </a>
          )}

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ── Body (Viewer + Notes Sidebar) ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative">

        {/* DRM Blur Overlay — triggered by screenshot attempt */}
        {isDrmBlurred && (
          <div className="absolute inset-0 z-40 bg-black/90 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="p-4 rounded-3xl bg-rose-500/20 border border-rose-500/40 text-rose-400">
              <ShieldAlert className="h-12 w-12" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="text-xl font-bold text-white">Screen Capture Blocked</h3>
              <p className="text-xs text-slate-300">
                This document is protected. Screen capture and print have been blocked to protect course materials.
              </p>
            </div>
            <button
              onClick={() => unblurNow()}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Resume Reading
            </button>
          </div>
        )}

        {/* ── PDF Viewer ────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden bg-slate-950 p-2 sm:p-4 flex flex-col items-center justify-center relative">

          {/* Watermark banner — shown when doc has watermark setting */}
          {(watermarkEnabled || !doc?.isPublic) && (
            <div className="w-full max-w-5xl mb-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                Watermark: <strong className="text-slate-200">{watermarkText} • {currentUser?.name} • {currentUser?.email}</strong>
              </span>
            </div>
          )}

          {/* PDF Frame — pdfContainerRef enables INSTANT DOM blur (no React re-render lag) */}
          <div
            ref={pdfContainerRef}
            className="w-full max-w-5xl flex-1 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative overflow-hidden"
            style={
              restrictScreenCapture
                ? { isolation: 'isolate', transform: 'translateZ(0)' }
                : {}
            }
          >
            {/* Transparent overlay to block right-click/drag when download is disabled */}
            {!allowDownload && (
              <div
                className="absolute inset-0 z-10 bg-transparent"
                onContextMenu={(e) => e.preventDefault()}
                style={{ cursor: 'default' }}
              />
            )}

            {/* <object> is the most reliable way to embed a PDF inline in Chrome/Edge/Firefox.
                The #toolbar=0 fragment hides the native download/print buttons.
                Falls back to <iframe>, then to a plain link. */}
            <object
              data={pdfSrc}
              type="application/pdf"
              className="w-full h-full rounded-2xl"
            >
              {/* iframe fallback (Firefox, some Edge versions) */}
              <iframe
                src={pdfSrc}
                title={doc?.title}
                className="w-full h-full border-0 rounded-2xl"
                style={{ display: 'block' }}
              >
                {/* Last-resort link fallback */}
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <FileText className="h-12 w-12 text-slate-500" />
                  <h4 className="text-base font-bold text-white">PDF Viewer Unavailable</h4>
                  <p className="text-xs text-slate-400">
                    Your browser cannot display inline PDFs.
                  </p>
                  {allowDownload && (
                    <a
                      href={localPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition"
                    >
                      Open PDF
                    </a>
                  )}
                </div>
              </iframe>
            </object>
          </div>
        </div>

        {/* ── Right Notes / Info Sidebar ───────────────────────────────── */}
        <div className="w-72 border-l border-slate-800 bg-slate-900/95 flex flex-col justify-between shrink-0 hidden lg:flex">
          {/* Tabs */}
          <div>
            <div className="flex border-b border-slate-800 p-1 bg-slate-950/50">
              {[
                { id: 'notes',    label: 'My Notes',   icon: Edit3 },
                { id: 'progress', label: 'Progress',   icon: Clock },
                { id: 'security', label: 'Security',   icon: ShieldCheck },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 py-2 px-1 text-[11px] font-semibold rounded-lg flex items-center justify-center gap-1 transition ${
                      activeTab === tab.id
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-4 space-y-4">
              {/* Notes Tab */}
              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <span className="text-xs font-bold text-white">Study Notes</span>
                  <textarea
                    value={notesText}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    placeholder="Take notes while reading. Auto-saved."
                    className="w-full h-72 p-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 outline-none text-xs text-slate-200 resize-none font-sans leading-relaxed placeholder:text-slate-600"
                    style={preventTextSelection ? { userSelect: 'text', WebkitUserSelect: 'text' } : {}}
                  />
                  <p className="text-[10px] text-slate-500">
                    Private to {currentUser?.email}
                  </p>
                </div>
              )}

              {/* Progress Tab */}
              {activeTab === 'progress' && (
                <div className="space-y-3 text-xs">
                  <h4 className="text-xs font-bold text-white">Reading Progress</h4>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Session Time:</span>
                      <span className="font-mono text-emerald-400 font-bold">{activeDwellSeconds}s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Reading:</span>
                      <span className="font-mono text-white font-bold">
                        {Math.round((progress.secondsSpent || 0) / 60)} mins
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Page:</span>
                      <span className="font-mono text-indigo-400 font-bold">
                        {currentPage} / {totalPages}
                      </span>
                    </div>
                  </div>
                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Completion</span>
                      <span>{Math.round((currentPage / totalPages) * 100)}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800">
                      <div
                        className="h-1.5 rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${(currentPage / totalPages) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Security Tab */}
              {activeTab === 'security' && (
                <div className="space-y-3 text-xs">
                  <h4 className="text-xs font-bold text-white">Document Security</h4>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                    {[
                      { label: 'Download',       allowed: allowDownload },
                      { label: 'Print',          allowed: allowPrint },
                      { label: 'Text Selection', allowed: !preventTextSelection },
                      { label: 'Screen Capture', allowed: !restrictScreenCapture },
                    ].map(({ label, allowed }) => (
                      <div key={label} className="flex items-center justify-between">
                        <span className="text-slate-400">{label}:</span>
                        <span className={allowed ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                          {allowed ? 'Allowed' : 'Blocked'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-mono space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Doc ID:</span>
                      <span className="text-slate-300 truncate max-w-[130px]">{doc?.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Watermark:</span>
                      <span className={watermarkEnabled ? 'text-emerald-400' : 'text-slate-500'}>
                        {watermarkEnabled ? 'On' : 'Off'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-slate-800 text-[10px] text-slate-500 text-center font-mono">
            EduNexus LMS • SuperShelf DRM
          </div>
        </div>
      </div>
    </div>
  );
}
