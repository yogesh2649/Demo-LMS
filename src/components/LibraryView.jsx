import React, { useState } from 'react';
import { useLms } from '../context/LmsContext';
import { SuperShelfService } from '../services/supershelfService';
import {
  Library,
  Search,
  Filter,
  FileText,
  Lock,
  Unlock,
  Key,
  ShieldCheck,
  Eye,
  RefreshCw,
  Copy,
  Check,
  Download,
  Printer,
  Sparkles,
  ExternalLink,
  Layers,
  Calendar,
  AlertTriangle,
  Info,
  Terminal,
} from 'lucide-react';

export default function LibraryView() {
  const {
    documents,
    loadingDocs,
    refreshDocuments,
    openInReader,
    config,
    isLiveConnection,
    currentUser,
  } = useLms();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); // all | private | public | watermarked
  const [viewMode, setViewMode] = useState('grid'); // grid | table
  const [copiedId, setCopiedId] = useState(null);

  // Token Modal State
  const [tokenModalDoc, setTokenModalDoc] = useState(null);
  const [tokenEmail, setTokenEmail] = useState(currentUser.email);
  const [tokenWatermark, setTokenWatermark] = useState(`STUDENT: ${currentUser.name} (${currentUser.id})`);
  const [tokenTtl, setTokenTtl] = useState(86400);
  const [allowDownload, setAllowDownload] = useState(false);
  const [allowPrint, setAllowPrint] = useState(false);
  const [generatedTokenResult, setGeneratedTokenResult] = useState(null);
  const [isMinting, setIsMinting] = useState(false);
  const [tokenError, setTokenError] = useState(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Copy helper
  const copyToClipboard = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter documents
  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.id.toLowerCase().includes(search.toLowerCase()) ||
      (doc.filename && doc.filename.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterType === 'private') return !doc.isPublic;
    if (filterType === 'public') return doc.isPublic;
    if (filterType === 'watermarked') return Boolean(doc.settings?.watermark?.enabled);
    return true;
  });

  // Open Token Modal
  const openTokenModal = (doc) => {
    setTokenModalDoc(doc);
    setTokenEmail(currentUser.email);
    setTokenWatermark(`${currentUser.name} • ${currentUser.id} • ${new Date().toLocaleDateString()}`);
    setAllowDownload(Boolean(doc.settings?.allowDownload));
    setAllowPrint(Boolean(doc.settings?.allowPrint));
    setGeneratedTokenResult(null);
    setTokenError(null);
    setCopiedToken(false);
  };

  // Mint Token
  const handleMintToken = async () => {
    if (!tokenModalDoc) return;
    setIsMinting(true);
    setTokenError(null);
    try {
      const result = await SuperShelfService.generateViewingToken({
        documentId: tokenModalDoc.id,
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        useProxy: config.useProxy,
        userEmail: tokenEmail,
        watermarkText: tokenWatermark,
        expiresInSeconds: Number(tokenTtl),
        allowDownload,
        allowPrint,
      });
      setGeneratedTokenResult(result);
    } catch (err) {
      setTokenError(err.message || 'Token generation failed');
    } finally {
      setIsMinting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Sync Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <Library className="h-6 w-6 text-indigo-400" />
              <span>SuperShelf PDF Document Library</span>
            </h1>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${isLiveConnection ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
              {isLiveConnection ? 'Live Connected' : 'Auto-Sync Library'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Curriculum textbooks and course documents streamed securely from SuperShelf cloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => refreshDocuments()}
            disabled={loadingDocs}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingDocs ? 'animate-spin text-indigo-400' : ''}`} />
            <span>{loadingDocs ? 'Syncing...' : 'Sync SuperShelf'}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, document ID, or filename..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 outline-none text-slate-200 placeholder:text-slate-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          {[
            { id: 'all', label: `All (${documents.length})` },
            { id: 'private', label: `Private DRM (${documents.filter((d) => !d.isPublic).length})` },
            { id: 'public', label: `Public (${documents.filter((d) => d.isPublic).length})` },
            { id: 'watermarked', label: 'Watermarked' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Document Grid */}
      {filteredDocs.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-slate-900/40 border border-slate-800 space-y-3">
          <FileText className="h-10 w-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No documents match your query</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try adjusting your search keywords or sync again with SuperShelf.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDocs.map((doc) => {
            const isPrivate = !doc.isPublic;
            const hasWatermark = doc.settings?.watermark?.enabled;
            const hasLeadGate = doc.settings?.leadGate?.enabled;
            const allowDl = doc.settings?.allowDownload;

            return (
              <div
                key={doc.id}
                className="p-5 rounded-3xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4 group shadow-lg shadow-black/20"
              >
                {/* Top Info */}
                <div className="space-y-3">
                  {/* Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        isPrivate
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      {isPrivate ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                      <span>{isPrivate ? 'Zero-Trust DRM' : 'Public Access'}</span>
                    </span>

                    <span className="text-[10px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-md">
                      {doc.numPages} Pages
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
                    {doc.title}
                  </h3>

                  {/* Description or details */}
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {doc.description || `Secure PDF hosted on SuperShelf cloud. Storage key: ${doc.filename || doc.storageKey || 'document.pdf'}`}
                  </p>

                  {/* Security Features Tag Cloud */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {hasWatermark && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        Forensic Watermark
                      </span>
                    )}
                    {hasLeadGate && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                        Lead Gate ({doc.settings.leadGate.gateType})
                      </span>
                    )}
                    {allowDl ? (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                        Download Allowed
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">
                        No Download (Canvas DRM)
                      </span>
                    )}
                  </div>
                </div>

                {/* ID & Actions footer */}
                <div className="space-y-3 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <div className="flex items-center gap-1.5 truncate max-w-[190px]">
                      <span>ID:</span>
                      <span className="text-slate-300 truncate">{doc.id}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(doc.id, doc.id)}
                      className="text-slate-400 hover:text-white transition"
                      title="Copy Document ID"
                    >
                      {copiedId === doc.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>

                  <button
                    onClick={() => openInReader(doc)}
                    className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Open in Reader</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
