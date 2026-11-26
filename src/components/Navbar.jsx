import React, { useState } from 'react';
import { useLms } from '../context/LmsContext';
import {
  BookOpen,
  Search,
  Key,
  ShieldCheck,
  RefreshCw,
  UserCheck,
  GraduationCap,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Wifi,
  WifiOff,
} from 'lucide-react';

export default function Navbar() {
  const {
    currentUser,
    userRole,
    switchUser,
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    connectionStatus,
    isLiveConnection,
    loadingDocs,
    refreshDocuments,
    config,
    documents,
  } = useLms();

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between">
      {/* Brand & Title */}
      <div className="flex items-center gap-3">
        <div
          onClick={() => setActiveView('dashboard')}
          className="cursor-pointer flex items-center gap-2.5 group"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-white group-hover:text-indigo-300 transition-colors">
                EduNexus <span className="text-indigo-400">LMS</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                PRO
              </span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1">
              Powered by <span className="text-emerald-400 font-semibold">SuperShelf</span> PDF Cloud
            </p>
          </div>
        </div>
      </div>

      {/* Global Search Bar */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search courses, textbooks, PDFs, and chapters..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-1.5 text-xs rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-slate-200 placeholder:text-slate-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-300"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Right Controls: Connection Pill, Sync Button, User Switcher */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* SuperShelf Connection Pill */}
        <button
          onClick={() => setActiveView('library')}
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full border text-xs font-mono transition-all ${
            isLiveConnection
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              : connectionStatus.status === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
              : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/20'
          }`}
          title="SuperShelf Cloud PDF Engine Connected"
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isLiveConnection ? 'bg-emerald-400' : 'bg-indigo-400'
              }`}
            ></span>
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isLiveConnection ? 'bg-emerald-500' : 'bg-indigo-500'
              }`}
            ></span>
          </span>
          <span className="hidden sm:inline font-semibold">
            {isLiveConnection ? 'SuperShelf Connected' : 'SuperShelf Sync Active'}
          </span>
          <span className="text-[10px] opacity-75 hidden lg:inline">
            ({documents.length} PDFs)
          </span>
        </button>

        {/* Sync / Refresh Button */}
        <button
          onClick={() => refreshDocuments()}
          disabled={loadingDocs}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
          title="Sync PDFs from SuperShelf via API Key"
        >
          <RefreshCw className={`h-4 w-4 ${loadingDocs ? 'animate-spin text-indigo-400' : ''}`} />
        </button>

        {/* User Role Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="h-7 w-7 rounded-lg object-cover border border-slate-700"
            />
            <div className="hidden xl:block text-left text-xs leading-tight">
              <div className="font-semibold text-slate-200">{currentUser.name}</div>
              <div className="text-[10px] text-slate-400 capitalize">{userRole}</div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {userDropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2"
              onMouseLeave={() => setUserDropdownOpen(false)}
            >
              <div className="p-2 border-b border-slate-800/80 mb-1">
                <p className="text-xs font-bold text-white">{currentUser.name}</p>
                <p className="text-[11px] text-slate-400">{currentUser.email}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-indigo-400">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Dynamic Watermarking Enabled</span>
                </div>
              </div>

              <div className="space-y-1">
                <button
                  onClick={() => {
                    switchUser('student');
                    setUserDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition ${
                    userRole === 'student'
                      ? 'bg-indigo-600/20 text-indigo-300 font-bold border border-indigo-500/30'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    <span>Student View</span>
                  </div>
                  {userRole === 'student' && <span className="text-[10px]">Active</span>}
                </button>

                <button
                  onClick={() => {
                    switchUser('instructor');
                    setUserDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition ${
                    userRole === 'instructor'
                      ? 'bg-indigo-600/20 text-indigo-300 font-bold border border-indigo-500/30'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4" />
                    <span>Instructor / Faculty View</span>
                  </div>
                  {userRole === 'instructor' && <span className="text-[10px]">Active</span>}
                </button>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400 p-1 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">SuperShelf PDFs:</span>
                <span className="font-mono text-[10px] text-emerald-400 font-semibold">{documents.length} Loaded</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
