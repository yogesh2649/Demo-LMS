import React from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { useLms } from '../context/LmsContext';

/** Shows why the live SuperShelf API call failed, instead of silently using demo data. */
export default function ApiErrorBanner() {
  const { apiError, dismissApiError, refreshDocuments, loadingDocs } = useLms();
  if (!apiError) return null;

  const fallbackNote =
    apiError.source === 'token'
      ? 'The reader is using a simulated viewing token, not one issued by SuperShelf.'
      : 'The LMS is showing built-in demo documents, not your SuperShelf library.';

  return (
    <div
      role="alert"
      className="mb-6 p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-start gap-3"
    >
      <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0 space-y-1">
        <h3 className="text-sm font-bold text-rose-100">{apiError.title}</h3>
        <p className="text-xs text-rose-200/90">{apiError.hint}</p>
        <p className="text-xs text-amber-300/90">{fallbackNote}</p>
        {apiError.detail && (
          <p className="text-[11px] font-mono text-rose-300/70 break-words">
            Server said: {apiError.detail}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => refreshDocuments()}
          disabled={loadingDocs}
          className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingDocs ? 'animate-spin' : ''}`} />
          Retry
        </button>
        <button
          onClick={dismissApiError}
          className="p-1.5 rounded-lg text-rose-300 hover:text-white hover:bg-rose-500/20 transition"
          title="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
