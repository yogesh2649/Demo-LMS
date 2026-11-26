import React from 'react';
import { useLms } from '../context/LmsContext';
import {
  LayoutDashboard,
  GraduationCap,
  Library,
  BookOpenText,
  KeyRound,
  BarChart3,
  ExternalLink,
  ShieldAlert,
  Server,
  Sparkles,
} from 'lucide-react';

export default function Sidebar() {
  const {
    activeView,
    setActiveView,
    documents,
    activeReaderDoc,
    config,
    isLiveConnection,
  } = useLms();

  const navItems = [
    {
      id: 'dashboard',
      label: 'LMS Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'courses',
      label: 'Course Curriculum',
      icon: GraduationCap,
      badge: '4 Courses',
    },
    {
      id: 'library',
      label: 'SuperShelf PDFs',
      icon: Library,
      badge: `${documents.length} Files`,
      highlight: true,
    },
    {
      id: 'reader',
      label: 'Secure PDF Reader',
      icon: BookOpenText,
      badge: activeReaderDoc ? '1 Open' : null,
      pulse: Boolean(activeReaderDoc),
    },
    {
      id: 'analytics',
      label: 'Reading Telemetry',
      icon: BarChart3,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-950/70 p-4 flex flex-col justify-between shrink-0 hidden md:flex">
      <div className="space-y-6">
        {/* Navigation Section */}
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">
            Main Navigation
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 transition-colors ${
                        isActive
                          ? 'text-white'
                          : item.highlight
                          ? 'text-indigo-400 group-hover:text-indigo-300'
                          : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.pulse
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse'
                          : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Integration Status Card */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/40 border border-indigo-500/20 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-400 flex items-center gap-1.5">
              <Server className="h-3 w-3" />
              SuperShelf Gateway
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                isLiveConnection ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            Fetching DRM-protected vectors via SuperShelf API Key with forensic watermarking.
          </p>

          <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 font-mono text-[10px] text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>Status:</span>
              <span className={isLiveConnection ? 'text-emerald-400 font-bold' : 'text-indigo-400'}>
                {isLiveConnection ? 'Live Connected' : 'Synchronized'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Security:</span>
              <span className="text-slate-300">
                Zero-Trust DRM
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer / System Meta */}
      <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 space-y-1">
        <div className="flex items-center justify-between">
          <span>EduNexus LMS</span>
          <span className="font-mono text-[10px]">v2.6-lms</span>
        </div>
        <div className="text-[10px] text-slate-600">
          SuperShelf SDK v1.0 • Canvas DRM
        </div>
      </div>
    </aside>
  );
}
