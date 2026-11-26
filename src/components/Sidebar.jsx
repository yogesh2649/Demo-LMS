import React from 'react';
import { useLms } from '../context/LmsContext';
import {
  LayoutDashboard,
  GraduationCap,
  Library,
  BookOpenText,
} from 'lucide-react';

export default function Sidebar() {
  const { activeView, setActiveView, documents, activeReaderDoc } = useLms();

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'courses',
      label: 'Courses',
      icon: GraduationCap,
      badge: '4 Courses',
    },
    {
      id: 'library',
      label: 'Library',
      icon: Library,
      badge: `${documents.length} PDFs`,
      highlight: true,
    },
    {
      id: 'reader',
      label: 'PDF Reader',
      icon: BookOpenText,
      badge: activeReaderDoc ? '1 Open' : null,
      pulse: Boolean(activeReaderDoc),
    },
  ];

  return (
    <aside className="w-56 border-r border-slate-800 bg-slate-950/70 p-4 flex flex-col justify-between shrink-0 hidden md:flex">
      <div>
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">
          Navigation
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

      {/* Footer */}
      <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 space-y-1">
        <div className="flex items-center justify-between">
          <span>EduNexus LMS</span>
          <span className="font-mono text-[10px]">v2.6</span>
        </div>
        <div className="text-[10px] text-slate-600">Powered by SuperShelf</div>
      </div>
    </aside>
  );
}
