import React from 'react';
import { useLms } from '../context/LmsContext';
import {
  BarChart3,
  Clock,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  FileText,
  Calendar,
  Sparkles,
  ShieldCheck,
  Award,
} from 'lucide-react';

export default function AnalyticsView() {
  const {
    readingProgress,
    documents,
    courses,
    currentUser,
  } = useLms();

  const totalReadingSeconds = Object.values(readingProgress).reduce(
    (acc, p) => acc + (p.secondsSpent || 0),
    0
  );
  const totalMinutes = Math.round(totalReadingSeconds / 60);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="h-6 w-6 text-indigo-400" />
            <span>Student Reading Telemetry & Analytics</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time engagement telemetry captured from the SuperShelf canvas viewer for {currentUser.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
            Student ID: {currentUser.id}
          </span>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Total Dwell Time</span>
            <Clock className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{totalMinutes}m</div>
          <div className="text-[11px] text-slate-500">Across all SuperShelf PDFs</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Documents Engaged</span>
            <BookOpen className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            {Object.keys(readingProgress).length}
          </div>
          <div className="text-[11px] text-slate-500">Active reading sessions</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Curriculum Progress</span>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            {Math.round(courses.reduce((acc, c) => acc + c.progress, 0) / courses.length)}%
          </div>
          <div className="text-[11px] text-slate-500">Average syllabus completion</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">DRM Watermarks</span>
            <ShieldCheck className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">100%</div>
          <div className="text-[11px] text-slate-500">Forensically tagged</div>
        </div>
      </div>

      {/* Per Document Reading Breakdown Table */}
      <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4 shadow-xl">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FileText className="h-4 w-4 text-indigo-400" />
          <span>Granular Reading Dwell Time per Document</span>
        </h3>

        <div className="rounded-2xl border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-mono text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Document Title</th>
                <th className="py-3 px-4">Current Page</th>
                <th className="py-3 px-4">Total Pages</th>
                <th className="py-3 px-4">Time Spent</th>
                <th className="py-3 px-4">Completion</th>
                <th className="py-3 px-4">Last Read</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {documents.map((doc) => {
                const prog = readingProgress[doc.id] || {
                  currentPage: 1,
                  totalPages: doc.numPages || 14,
                  secondsSpent: 0,
                  lastRead: null,
                };
                const totalPages = doc.numPages || 14;
                const percent = Math.min(100, Math.round(((prog.currentPage || 1) / totalPages) * 100));

                return (
                  <tr key={doc.id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white truncate max-w-xs">{doc.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{doc.id}</div>
                    </td>
                    <td className="py-3 px-4 font-mono">{prog.currentPage || 1}</td>
                    <td className="py-3 px-4 font-mono">{totalPages}</td>
                    <td className="py-3 px-4 font-mono text-emerald-400 font-bold">
                      {Math.round((prog.secondsSpent || 0) / 60)}m {(prog.secondsSpent || 0) % 60}s
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">{percent}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[10px]">
                      {prog.lastRead ? new Date(prog.lastRead).toLocaleDateString() : 'Not started'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
