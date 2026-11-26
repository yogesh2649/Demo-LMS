import React from 'react';
import { useLms } from '../context/LmsContext';
import {
  BookOpen,
  ShieldCheck,
  Clock,
  Sparkles,
  ArrowRight,
  Key,
  Library,
  GraduationCap,
  FileText,
  Lock,
  Unlock,
  Eye,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

export default function DashboardView() {
  const {
    currentUser,
    userRole,
    courses,
    documents,
    readingProgress,
    openInReader,
    setActiveView,
    config,
    isLiveConnection,
    connectionStatus,
    refreshDocuments,
    loadingDocs,
  } = useLms();

  // Find recently read documents
  const recentDocId = Object.keys(readingProgress).sort((a, b) => {
    const timeA = new Date(readingProgress[a]?.lastRead || 0).getTime();
    const timeB = new Date(readingProgress[b]?.lastRead || 0).getTime();
    return timeB - timeA;
  })[0] || 'doc_sec_arch_2026';

  const recentDoc = documents.find((d) => d.id === recentDocId) || documents[0];
  const recentProgress = readingProgress[recentDoc?.id] || { currentPage: 1, totalPages: recentDoc?.numPages || 1, secondsSpent: 0 };

  const totalReadingSeconds = Object.values(readingProgress).reduce((acc, p) => acc + (p.secondsSpent || 0), 0);
  const totalReadingMinutes = Math.round(totalReadingSeconds / 60);

  const drmProtectedCount = documents.filter((d) => !d.isPublic).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 border border-indigo-500/20 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Academic Year 2026-27 • Semester 4</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, <span className="text-indigo-400">{currentUser.name}</span>
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Access your enrolled curriculum and courseware. All textbooks and whitepapers are streamed securely via the <strong className="text-white">SuperShelf PDF Engine</strong> using tokenized canvas rendering.
            </p>
          </div>

          {/* Quick CTA */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveView('library')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-indigo-600/30 flex items-center gap-2"
            >
              <Library className="h-4 w-4" />
              <span>Explore SuperShelf PDFs</span>
            </button>
            <button
              onClick={() => setActiveView('courses')}
              className="px-4 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700 font-semibold text-xs transition flex items-center gap-2"
            >
              <GraduationCap className="h-4 w-4 text-cyan-400" />
              <span>Course Curriculum</span>
            </button>
          </div>
        </div>
      </div>

      {/* SuperShelf Integration Diagnostics Strip */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isLiveConnection ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">SuperShelf Integration Status</span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${isLiveConnection ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
                {isLiveConnection ? 'Live Connected' : 'Auto-Sync Mode'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Zero-Trust PDF Cloud Delivery • <span className="text-emerald-400 font-medium">{documents.length} Course Documents Available</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={() => refreshDocuments()}
            disabled={loadingDocs}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            {loadingDocs ? 'Fetching...' : 'Re-sync Documents'}
          </button>
          <button
            onClick={() => setActiveView('library')}
            className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
          >
            Open Library <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">SuperShelf PDFs</span>
            <FileText className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{documents.length}</div>
          <div className="text-[11px] text-emerald-400 font-medium">Fetched from API Key</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Zero-Trust DRM Protected</span>
            <Lock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{drmProtectedCount}</div>
          <div className="text-[11px] text-slate-400 font-medium">Private HMAC token required</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Active LMS Courses</span>
            <GraduationCap className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{courses.filter((c) => c.enrolled).length}</div>
          <div className="text-[11px] text-indigo-400 font-medium">Linked reading materials</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Reading Engagement</span>
            <Clock className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{totalReadingMinutes}m</div>
          <div className="text-[11px] text-slate-400 font-medium">Active dwell time in LMS</div>
        </div>
      </div>

      {/* Main Split Section: Continue Reading & Quick Course Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Continue Reading Card (Left 2 cols) */}
        {recentDoc && (
          <div className="lg:col-span-2 p-6 rounded-3xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold tracking-wider text-indigo-400 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5" />
                Resume Document Reading
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {recentDoc.numPages} Pages Total
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white leading-snug">
                {recentDoc.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-2">
                {recentDoc.description || 'Secure reading resource streamed via SuperShelf with forensic watermark and DRM protection.'}
              </p>
            </div>

            {/* Reading Progress Indicator */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Reading Progress: Page {recentProgress.currentPage} of {recentDoc.numPages || 14}</span>
                <span className="font-bold text-indigo-400">
                  {Math.round(((recentProgress.currentPage || 1) / (recentDoc.numPages || 14)) * 100)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.round(((recentProgress.currentPage || 1) / (recentDoc.numPages || 14)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-slate-800/80">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Forensic watermark: {currentUser.name}</span>
              </div>

              <button
                onClick={() => openInReader(recentDoc)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition flex items-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                <span>Continue Reading</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* SuperShelf Live Features Card */}
        <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <span className="text-xs uppercase font-bold tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Zero-Trust DRM Engine
            </span>
            <h4 className="text-sm font-bold text-white">How SuperShelf Protects LMS Content</h4>
            <ul className="text-xs text-slate-400 space-y-2.5">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>No Raw PDF Exposed:</strong> Mozilla PDF.js streams canvas vector slices directly.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Anti-Screenshot Defense:</strong> Hardware-accelerated blur on Snipping Tool & PrintScreen.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>HMAC Micro-Tokens:</strong> Generated per-student via API Key with customizable expiries.</span>
              </li>
            </ul>
          </div>

          <button
            onClick={() => setActiveView('library')}
            className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition text-center"
          >
            Browse All Documents
          </button>
        </div>
      </div>

      {/* Course Curriculum Highlights */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Enrolled Course Curriculum</h3>
            <p className="text-xs text-slate-400">Courses linked with SuperShelf reading resources</p>
          </div>
          <button
            onClick={() => setActiveView('courses')}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
          >
            View All Courses <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.filter((c) => c.enrolled).map((course) => (
            <div
              key={course.id}
              className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/40 transition group flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    {course.code}
                  </span>
                  <span className="text-xs font-bold text-slate-400">{course.progress}% Complete</span>
                </div>
                <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                  {course.title}
                </h4>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {course.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-800/80">
                <div className="text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Instructor: {course.instructor}</span>
                  <span className="text-indigo-400 font-semibold">{course.modules.length} Modules</span>
                </div>

                <button
                  onClick={() => setActiveView('courses')}
                  className="w-full py-1.5 px-3 rounded-xl bg-slate-800 group-hover:bg-indigo-600 text-slate-200 group-hover:text-white text-xs font-semibold transition flex items-center justify-center gap-1.5"
                >
                  <span>Open Syllabus & Readings</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
