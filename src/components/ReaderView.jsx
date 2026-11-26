import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLms } from '../context/LmsContext';
import SecurePdfCanvas from './SecurePdfCanvas';
import { SuperShelfService } from '../services/supershelfService';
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
    activeTokenDetails,
    isMintingToken,
    openInReader,
    isLiveConnection,
    config,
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
  // Secure by default: documents from the live SuperShelf API often arrive
  // without a `settings` block — capture protection must not silently turn off.
  const restrictScreenCapture= doc?.settings?.restrictScreenCapture ?? true;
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
  const [pdfNumPages, setPdfNumPages]       = useState(null);

  const readerContainerRef = useRef(null);
  // Direct ref to the PDF container — lets us blur it via DOM style instantly,
  // without waiting for a React re-render cycle (eliminates the capture time-gap).
  const pdfContainerRef = useRef(null);
  const totalPages = pdfNumPages || doc?.numPages || 14;

  // Real PDF file path served from public/documents/
  const localPdfUrl = `/documents/${doc?.filename || `${doc?.id}.pdf`}`;

  // ── Where the PDF bytes come from ─────────────────────────────────────────
  // Live SuperShelf documents are streamed from GET /documents/:id/view with
  // the viewing token in a header (never in the URL). Demo documents use the
  // copies bundled in public/documents/.
  const tokenForThisDoc =
    activeTokenDetails &&
    (!activeTokenDetails.documentId || activeTokenDetails.documentId === doc?.id)
      ? activeTokenDetails
      : null;
  const hasRealToken = Boolean(activeToken && tokenForThisDoc && !tokenForThisDoc.isSimulated);

  // Opened via the sidebar (no token minted for this doc yet) → mint one.
  useEffect(() => {
    if (isLiveConnection && doc && !tokenForThisDoc && !isMintingToken) {
      openInReader(doc, activeReaderCourse);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLiveConnection, doc?.id, Boolean(tokenForThisDoc), isMintingToken]);

  let pdfSource = { url: localPdfUrl, httpHeaders: undefined, error: null };
  let downloadUrl = localPdfUrl;
  if (isLiveConnection) {
    if (hasRealToken) {
      pdfSource = {
        url: SuperShelfService.resolveUrl(`/api/v1/documents/${encodeURIComponent(doc.id)}/view`, config.baseUrl, config.useProxy),
        httpHeaders: { 'X-Viewer-Token': activeToken },
        error: null,
      };
      downloadUrl = SuperShelfService.resolveUrl(
        `/api/v1/documents/${encodeURIComponent(doc.id)}/download?token=${encodeURIComponent(activeToken)}`,
        config.baseUrl,
        config.useProxy
      );
    } else if (tokenForThisDoc?.isSimulated) {
      pdfSource = { url: null, error: 'SuperShelf did not issue a viewing token for this document.' };
    } else {
      pdfSource = { url: null, error: null }; // token on its way
    }
  }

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

  // ── DRM: Screen-capture deterrence ─────────────────────────────────────
  //
  // A web page cannot block OS screenshots outright. What it can do:
  //   • Hide the page *before* the OS freezes the screen. Win+Shift+S, Win+PrtSc,
  //     Win+G and Win+Alt+R all start with the Windows key, and the browser gets
  //     that keydown first — so we hide on the Windows/⌘ key itself.
  //   • Hide whenever the window loses focus or the pointer leaves the window
  //     (launching Snipping Tool / OBS from the taskbar, delayed snips).
  //   • Burn a per-user watermark into the rendered pixels so anything that
  //     still gets captured is traceable.
  //
  // Two levels of hiding, applied by direct DOM mutation (same frame, no
  // React render delay):
  //   hard → capture shortcut / focus lost; stays until "Resume Reading"
  //   soft → pointer outside the window; lifts when the pointer returns
  const hardBlockRef = useRef(false);
  const softHideRef  = useRef(false);

  const applyHidden = useCallback(() => {
    const el = pdfContainerRef.current;
    if (!el) return;
    const hidden = hardBlockRef.current || softHideRef.current;
    el.style.transition    = 'none';
    el.style.filter        = hidden ? 'blur(40px) brightness(0)' : '';
    el.style.opacity       = hidden ? '0' : '';
    el.style.pointerEvents = hidden ? 'none' : '';
  }, []);

  const blurNow = useCallback(() => {
    if (!restrictScreenCapture) return;
    hardBlockRef.current = true;
    applyHidden();
    setIsDrmBlurred(true);
  }, [restrictScreenCapture, applyHidden]);

  const unblurNow = useCallback(() => {
    hardBlockRef.current = false;
    softHideRef.current = false;
    applyHidden();
    setIsDrmBlurred(false);
  }, [applyHidden]);

  useEffect(() => {
    if (!restrictScreenCapture) return;

    const scrubClipboard = () => {
      try { navigator.clipboard?.writeText('DRM Protected – capture blocked').catch(() => {}); } catch (_) {}
    };

    const handleKeyDown = (e) => {
      const k = e.key;
      const mod = e.metaKey || e.ctrlKey;
      const matched =
        k === 'Meta' || k === 'OS' ||                       // Windows / ⌘ key — precedes every OS capture chord
        k === 'PrintScreen' || e.keyCode === 44 ||
        (mod && e.shiftKey && ['s', 'S', '3', '4', '5'].includes(k)) ||
        (mod && ['p', 'P', 's', 'S'].includes(k));          // print / save page
      if (matched) {
        if (k !== 'Meta' && k !== 'OS') { e.preventDefault(); e.stopPropagation(); }
        blurNow();
      }
    };

    // Windows only delivers PrintScreen on keyup — scrub what it put on the clipboard.
    const handleKeyUp = (e) => {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        blurNow();
        scrubClipboard();
        setTimeout(scrubClipboard, 300);
      }
    };

    const handleVisibilityChange = () => { if (document.hidden) blurNow(); };
    const handleWindowBlur = () => blurNow();

    const root = document.documentElement;
    const handlePointerLeave = () => { softHideRef.current = true; applyHidden(); };
    const handlePointerEnter = () => { softHideRef.current = false; applyHidden(); };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    root.addEventListener('mouseleave', handlePointerLeave);
    root.addEventListener('mouseenter', handlePointerEnter);

    // Not focused at mount (e.g. opened in a background tab) → start hidden
    if (!document.hasFocus()) blurNow();

    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      root.removeEventListener('mouseleave', handlePointerLeave);
      root.removeEventListener('mouseenter', handlePointerEnter);
    };
  }, [restrictScreenCapture, blurNow, applyHidden]);

  // Block print entirely while capture restriction is on
  useEffect(() => {
    if (!restrictScreenCapture) return;
    const onBeforePrint = () => blurNow();
    window.addEventListener('beforeprint', onBeforePrint);
    return () => window.removeEventListener('beforeprint', onBeforePrint);
  }, [restrictScreenCapture, blurNow]);

  const burnWatermark = restrictScreenCapture || watermarkEnabled || !doc?.isPublic;
  const watermarkLines = useMemo(
    () => [watermarkText, currentUser?.name, currentUser?.email, new Date().toLocaleString()],
    [watermarkText, currentUser?.name, currentUser?.email]
  );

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
              {activeToken && (activeTokenDetails?.isSimulated ? (
                <span className="ml-2 font-mono text-amber-400">Simulated token (SuperShelf unavailable)</span>
              ) : (
                <span className="ml-2 font-mono text-emerald-400">Token Active</span>
              ))}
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
              href={downloadUrl}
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
            <SecurePdfCanvas
              url={pdfSource.url}
              httpHeaders={pdfSource.httpHeaders}
              errorMessage={pdfSource.error}
              page={currentPage}
              zoom={zoomLevel}
              burnWatermark={burnWatermark}
              watermarkLines={watermarkLines}
              onNumPages={setPdfNumPages}
              onContextMenu={(e) => {
                if (!allowDownload || restrictScreenCapture) e.preventDefault();
              }}
            />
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
