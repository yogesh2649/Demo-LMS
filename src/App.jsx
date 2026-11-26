import React from 'react';
import { LmsProvider, useLms } from './context/LmsContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import CoursesView from './components/CoursesView';
import LibraryView from './components/LibraryView';
import ReaderView from './components/ReaderView';
import ApiErrorBanner from './components/ApiErrorBanner';

function LmsApp() {
  const { activeView } = useLms();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <ApiErrorBanner />
          {activeView === 'dashboard' && <DashboardView />}
          {activeView === 'courses'   && <CoursesView />}
          {activeView === 'library'   && <LibraryView />}
          {activeView === 'reader'    && <ReaderView />}
          {/* Unknown views fall back to dashboard */}
          {!['dashboard','courses','library','reader'].includes(activeView) && <DashboardView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <LmsProvider>
      <LmsApp />
    </LmsProvider>
  );
}
