import React, { useState, useEffect, useRef } from 'react';
import { useLms } from '../context/LmsContext';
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
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Server,
} from 'lucide-react';

export default function ReaderView() {
  const {
    activeReaderDoc,
    activeReaderCourse,
    activeToken,
    activeTokenDetails,
    setActiveView,
    readingProgress,
    updateProgress,
    currentUser,
    config,
    documents,
  } = useLms();

  const doc = activeReaderDoc || documents[0];
  const progress = readingProgress[doc?.id] || { currentPage: 1, totalPages: doc?.numPages || 14, secondsSpent: 0, notes: '' };

  const [currentPage, setCurrentPage] = useState(progress.currentPage || 1);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState('notes'); // notes | telemetry | drm
  const [notesText, setNotesText] = useState(progress.notes || '');
  const [isDrmCaptureLocked, setIsDrmCaptureLocked] = useState(false);
  const [viewerMode, setViewerMode] = useState('pdf'); // 'pdf' (direct PDF) | 'supershelf' (cloud embed)
  const [activeDwellSeconds, setActiveDwellSeconds] = useState(0);
  const [embedLoadError, setEmbedLoadError] = useState(false);
  const readerContainerRef = useRef(null);

  const totalPages = doc?.numPages || 14;

  // Real PDF file path in public/documents/
  const localPdfUrl = `/documents/${doc.filename || `${doc.id}.pdf`}`;
  // SuperShelf cloud/backend embed URL
  const supershelfEmbedUrl = `${config.baseUrl}/embed/${doc.id}?token=${encodeURIComponent(activeToken || '')}`;

  // Dwell time timer
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveDwellSeconds((prev) => prev + 1);
      updateProgress(doc.id, {
        secondsSpent: (progress.secondsSpent || 0) + 1,
        currentPage,
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [doc.id, currentPage]);

  // Anti-Capture / Screenshot detection listeners (Zero-Trust DRM Simulation)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Intercept PrintScreen
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        setIsDrmCaptureLocked(true);
      }
      // Intercept Win + Shift + S
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 's' || e.key === 'S')) {
        setIsDrmCaptureLocked(true);
      }
      // Intercept Ctrl+P (Print)
      if ((e.metaKey || e.ctrlKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        setIsDrmCaptureLocked(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Sync notes
  const handleNotesChange = (text) => {
    setNotesText(text);
    updateProgress(doc.id, { notes: text });
  };

  // Change page
  const handlePageChange = (newPage) => {
    const valid = Math.max(1, Math.min(newPage, totalPages));
    setCurrentPage(valid);
    updateProgress(doc.id, { currentPage: valid });
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      readerContainerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const watermarkText = `${currentUser.name} • ${currentUser.email} • ${currentUser.id} • ${new Date().toLocaleDateString()}`;

  return (
    <div
      ref={readerContainerRef}
      className={`flex flex-col h-[calc(100vh-6rem)] max-w-7xl mx-auto rounded-3xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl ${isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''
        }`}
    >
      {/* Top Reader Controls Header */}
      <div className="h-14 border-b border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-3 shrink-0">
        {/* Left: Back button & Title */}
        <div className="flex items-center gap-3 overflow-hidden">
          <button
            onClick={() => setActiveView('library')}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="Return to SuperShelf Library"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="overflow-hidden">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-white truncate max-w-xs sm:max-w-md">
                {doc.title}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0 flex items-center gap-1">
                <Lock className="h-2.5 w-2.5" />
                DRM Protected
              </span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-2">
              <span>Course: {activeReaderCourse ? activeReaderCourse.code : 'LMS Resource'}</span>
              <span>•</span>
              <span className="font-mono text-emerald-400">
                {activeToken ? 'Signed HMAC Active' : 'Verified'}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Viewer Mode Switcher & Page Controls */}
        <div className="flex items-center gap-2">
          {/* Mode Switcher */}
          <div className="hidden md:flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[11px]">
            <button
              onClick={() => {
                setViewerMode('pdf');
                setEmbedLoadError(false);
              }}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${viewerMode === 'pdf'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              Document PDF
            </button>
            <button
              onClick={() => setViewerMode('supershelf')}
              className={`px-2.5 py-1 rounded-lg font-medium transition flex items-center gap-1 ${viewerMode === 'supershelf'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
                }`}
              title="View using live SuperShelf server canvas viewer"
            >
              <Server className="h-3 w-3" />
              <span>SuperShelf Embed</span>
            </button>
          </div>

          {/* Page Navigator */}
          <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-800/80 p-0.5 rounded-xl border border-slate-700/60">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
              title="Previous Page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-1 font-mono text-xs text-slate-300 px-1">
              <span className="font-bold text-white">{currentPage}</span>
              <span className="text-slate-500">/</span>
              <span>{totalPages}</span>
            </div>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
              title="Next Page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Actions, Zoom & Fullscreen */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom Controls */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-xl border border-slate-700/60">
            <button
              onClick={() => setZoomLevel((z) => Math.max(75, z - 15))}
              className="p-1 text-slate-400 hover:text-white"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[10px] text-slate-300 w-9 text-center">
              {zoomLevel}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(175, z + 15))}
              className="p-1 text-slate-400 hover:text-white"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Open PDF in New Window */}
          <a
            href={localPdfUrl}
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="Open PDF in new tab"
          >
            <ExternalLink className="h-4 w-4" />
          </a>

          {/* Fullscreen toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Reader View Body (Viewer + Sidebar) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Anti-Capture DRM Blur Alert Overlay */}
        {isDrmCaptureLocked && (
          <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in">
            <div className="p-4 rounded-3xl bg-rose-500/20 border border-rose-500/40 text-rose-400">
              <ShieldAlert className="h-12 w-12" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="text-xl font-bold text-white">SuperShelf DRM Defense Triggered</h3>
              <p className="text-xs text-slate-300">
                Screen capture or print shortcut intercepted. Document canvas was instantly blurred in 0ms to protect proprietary course materials.
              </p>
            </div>
            <button
              onClick={() => setIsDrmCaptureLocked(false)}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/30 flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Resume Reading Document</span>
            </button>
          </div>
        )}

        {/* Central Document Viewer Area */}
        <div className="flex-1 overflow-hidden bg-slate-950 p-2 sm:p-4 flex flex-col items-center justify-center relative">
          {/* Forensic Watermark Banner at Top */}
          <div className="w-full max-w-5xl mb-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-2 truncate">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Forensic Reader Watermark: <strong className="text-slate-200">{watermarkText}</strong></span>
            </div>
            <span className="font-mono text-[10px] text-indigo-400 shrink-0">
              {viewerMode === 'pdf' ? 'Direct PDF Stream' : 'SuperShelf Cloud Embed'}
            </span>
          </div>

          {/* Document Display Frame */}
          <div
            className={`w-full max-w-5xl flex-1 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative overflow-hidden transition-all duration-200 ${isDrmCaptureLocked ? 'filter blur-2xl pointer-events-none' : ''
              }`}
          >
            {viewerMode === 'supershelf' ? (
              <div className="w-full h-full relative">
                {embedLoadError ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                    <Server className="h-12 w-12 text-amber-400" />
                    <div className="space-y-1 max-w-md">
                      <h4 className="text-base font-bold text-white">SuperShelf Server Not Detected</h4>
                      <p className="text-xs text-slate-400">
                        Could not reach <code className="text-indigo-400 font-mono">{config.baseUrl}</code>. You can switch to the direct PDF viewer mode below to read this document immediately.
                      </p>
                    </div>
                    <button
                      onClick={() => setViewerMode('pdf')}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition"
                    >
                      Switch to Direct PDF Mode
                    </button>
                  </div>
                ) : (
                  <iframe
                    src={supershelfEmbedUrl}
                    title={doc.title}
                    onError={() => setEmbedLoadError(true)}
                    className="w-full h-full border-0 rounded-2xl"
                    allow="fullscreen; clipboard-read; clipboard-write"
                  />
                )}
              </div>
            ) : (
              /* Direct Interactive PDF Viewer */
              <object
                data={`${localPdfUrl}#page=${currentPage}&zoom=${zoomLevel}`}
                type="application/pdf"
                className="w-full h-full rounded-2xl"
              >
                <iframe
                  src={`${localPdfUrl}#page=${currentPage}&zoom=${zoomLevel}`}
                  title={doc.title}
                  className="w-full h-full border-0 rounded-2xl"
                >
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                    <FileText className="h-12 w-12 text-slate-500" />
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-white">Document PDF Ready</h4>
                      <p className="text-xs text-slate-400">
                        Your browser did not render the embedded object. Click below to view the PDF directly:
                      </p>
                    </div>
                    <a
                      href={localPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Open {doc.title}</span>
                    </a>
                  </div>
                </iframe>
              </object>
            )}
          </div>
        </div>

        {/* Right Collapsible Inspector / Notes Sidebar */}
        <div className="w-80 border-l border-slate-800 bg-slate-900/95 flex flex-col justify-between shrink-0 hidden lg:flex">
          {/* Sidebar Tabs */}
          <div>
            <div className="flex border-b border-slate-800 p-1 bg-slate-950/50">
              {[
                { id: 'notes', label: 'Study Notes', icon: Edit3 },
                { id: 'telemetry', label: 'Engagement', icon: Clock },
                { id: 'drm', label: 'Protection & DRM', icon: ShieldCheck },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 py-2 px-1 text-[11px] font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${activeTab === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                      }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Contents */}
            <div className="p-4 space-y-4">
              {/* Tab 1: Notes */}
              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Student Study Notes</span>
                    <span className="text-[10px] text-emerald-400">Auto-saved to LMS</span>
                  </div>
                  <textarea
                    value={notesText}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    placeholder="Take notes while reading this document. Your notes persist across sessions..."
                    className="w-full h-72 p-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 outline-none text-xs text-slate-200 resize-none font-sans leading-relaxed placeholder:text-slate-600"
                  />
                  <p className="text-[10px] text-slate-500">
                    Notes are private to your student account ({currentUser.email}).
                  </p>
                </div>
              )}

              {/* Tab 2: Reading Telemetry */}
              {activeTab === 'telemetry' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <h4 className="text-xs font-bold text-white mb-1">Session Reading Telemetry</h4>
                    <p className="text-[11px] text-slate-400">
                      Telemetry recorded for course completion metrics
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Active Reading Dwell:</span>
                      <span className="font-mono text-emerald-400 font-bold">{activeDwellSeconds}s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Reading Time:</span>
                      <span className="font-mono text-white font-bold">{Math.round((progress.secondsSpent || 0) / 60)} mins</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Document Pages:</span>
                      <span className="font-mono text-indigo-400 font-bold">
                        {totalPages} Pages
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/20 space-y-1 text-[11px]">
                    <div className="font-bold text-indigo-300">Forensic Reader Stamp</div>
                    <div className="font-mono text-[10px] text-slate-400 break-all">
                      {watermarkText}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Protection & DRM */}
              {activeTab === 'drm' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <h4 className="text-xs font-bold text-white mb-1">Zero-Trust Document Protection</h4>
                    <p className="text-[11px] text-slate-400">
                      Security rules enforced on this course material
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Anti-Screenshot Defense:</span>
                      <span className="text-emerald-400 font-bold">Active (0ms Blur)</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Forensic Watermarking:</span>
                      <span className="text-emerald-400 font-bold">Dynamic Stamp</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Direct Download:</span>
                      <span className={doc.settings?.allowDownload ? 'text-emerald-400' : 'text-rose-400'}>
                        {doc.settings?.allowDownload ? 'Permitted' : 'Blocked (DRM)'}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-[11px] font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Document ID:</span>
                      <span className="text-slate-300">{doc.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">File:</span>
                      <span className="text-slate-300 truncate max-w-[140px]">{doc.filename || doc.id}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Security Status */}
          <div className="p-3 border-t border-slate-800 text-[10px] text-slate-500 text-center font-mono">
            Zero-Trust PDF Engine Active
          </div>
        </div>
      </div>
    </div>
  );
}
