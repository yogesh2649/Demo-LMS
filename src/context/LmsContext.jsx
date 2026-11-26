import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_SUPERSHELF_CONFIG,
  INITIAL_STUDENT,
  INITIAL_INSTRUCTOR,
  INITIAL_COURSES,
  MOCK_SUPERSHELF_DOCUMENTS,
} from '../constants';
import { SuperShelfService, onApiLog, describeApiError } from '../services/supershelfService';

const LmsContext = createContext(null);

const STORAGE_KEYS = {
  CONFIG: 'nexus_lms_supershelf_config',
  PROGRESS: 'nexus_lms_reading_progress',
  COURSES: 'nexus_lms_courses_state',
  USER_ROLE: 'nexus_lms_user_role',
};

export function LmsProvider({ children }) {
  // 1. SuperShelf API configuration
  const [config, setConfig] = useState(() => {
    try {
      const envKey = import.meta.env.VITE_SUPERSHELF_API_KEY;
      const envUrl = import.meta.env.VITE_SUPERSHELF_BASE_URL;
      const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SUPERSHELF_CONFIG,
          ...parsed,
          ...(envKey ? { apiKey: envKey } : {}),
          ...(envUrl ? { baseUrl: envUrl } : {}),
        };
      }
      return DEFAULT_SUPERSHELF_CONFIG;
    } catch {
      return DEFAULT_SUPERSHELF_CONFIG;
    }
  });

  // 2. Active User profile (Student vs Instructor)
  const [userRole, setUserRole] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.USER_ROLE) || 'student';
  });
  const currentUser = userRole === 'instructor' ? INITIAL_INSTRUCTOR : INITIAL_STUDENT;

  // 3. UI Navigation View
  const [activeView, setActiveView] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  // 4. SuperShelf Documents state
  const [documents, setDocuments] = useState(MOCK_SUPERSHELF_DOCUMENTS);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState(null);
  // Live-API failure the user should see: { source, title, hint, detail, status }
  const [apiError, setApiError] = useState(null);
  const [isLiveConnection, setIsLiveConnection] = useState(false);

  // 5. Connection Status
  const [connectionStatus, setConnectionStatus] = useState({
    status: 'idle',
    connected: false,
    latencyMs: null,
    message: 'Initializing connection...',
  });

  // 6. Reader state
  const [activeReaderDoc, setActiveReaderDoc] = useState(null);
  const [activeReaderCourse, setActiveReaderCourse] = useState(null);
  const [activeToken, setActiveToken] = useState(null);
  const [activeTokenDetails, setActiveTokenDetails] = useState(null);
  const [isMintingToken, setIsMintingToken] = useState(false);

  // 7. Course Curriculum State
  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COURSES);
      return saved ? JSON.parse(saved) : INITIAL_COURSES;
    } catch {
      return INITIAL_COURSES;
    }
  });

  // 8. Reading Progress and Notes per document
  const [readingProgress, setReadingProgress] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      return saved ? JSON.parse(saved) : {
        doc_sec_arch_2026: { currentPage: 4, totalPages: 14, secondsSpent: 420, completed: false, notes: 'Zero-trust canvas rendering prevents client scraping.' },
        doc_e7bce7cbc70da2a7: { currentPage: 12, totalPages: 112, secondsSpent: 1240, completed: false, notes: 'Decomposition: breaking complex problems into algorithms.' },
      };
    } catch {
      return {};
    }
  });

  // 9. Real-time API Logs for inspector
  const [apiLogs, setApiLogs] = useState([]);

  // Persist config
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    } catch (e) {
      console.error('Failed to save config to localStorage', e);
    }
  }, [config]);

  // Persist reading progress
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(readingProgress));
    } catch (e) {
      console.error('Failed to save reading progress', e);
    }
  }, [readingProgress]);

  // Persist courses state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(courses));
    } catch (e) {
      console.error('Failed to save courses state', e);
    }
  }, [courses]);

  // Listen to API logs
  useEffect(() => {
    const unsubscribe = onApiLog((logEntry) => {
      setApiLogs((prev) => [logEntry, ...prev.slice(0, 99)]);
    });
    return unsubscribe;
  }, []);

  // Fetch documents from SuperShelf using API Key
  const refreshDocuments = useCallback(async (customConfig = config) => {
    setLoadingDocs(true);
    setDocsError(null);
    try {
      const res = await SuperShelfService.fetchDocuments({
        apiKey: customConfig.apiKey,
        baseUrl: customConfig.baseUrl,
        useProxy: customConfig.useProxy,
        fallbackToMock: customConfig.fallbackToMock,
      });

      setDocuments(res.documents);
      setIsLiveConnection(!res.isMock);
      if (res.isMock && res.error) {
        setApiError({
          source: 'documents',
          status: res.status,
          detail: res.error,
          ...describeApiError({ status: res.status, message: res.error, source: 'documents', apiKey: customConfig.apiKey, baseUrl: customConfig.baseUrl, viaProxy: customConfig.useProxy }),
        });
      } else {
        setApiError((prev) => (prev?.source === 'documents' ? null : prev));
      }
      setConnectionStatus({
        status: res.isMock ? 'mock' : 'online',
        connected: true,
        latencyMs: res.durationMs,
        message: res.warning || `Fetched ${res.documents.length} PDFs from SuperShelf API`,
      });
      return res;
    } catch (err) {
      setDocsError(err.message);
      setApiError({
        source: 'documents',
        status: err.status || 0,
        detail: err.message,
        ...describeApiError({ status: err.status || 0, message: err.message, source: 'documents', apiKey: customConfig.apiKey, baseUrl: customConfig.baseUrl, viaProxy: customConfig.useProxy }),
      });
      setConnectionStatus({
        status: 'error',
        connected: false,
        latencyMs: null,
        message: err.message,
      });
      return { success: false, error: err.message };
    } finally {
      setLoadingDocs(false);
    }
  }, [config]);

  // Initial load
  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  // Test API Key Connection
  const testConnection = async (targetApiKey, targetUrl, targetProxy) => {
    const k = targetApiKey ?? config.apiKey;
    const u = targetUrl ?? config.baseUrl;
    const p = targetProxy ?? config.useProxy;

    const result = await SuperShelfService.testConnection({
      apiKey: k,
      baseUrl: u,
      useProxy: p,
    });

    setConnectionStatus(result);
    if (result.connected) {
      refreshDocuments({ ...config, apiKey: k, baseUrl: u, useProxy: p });
    }
    return result;
  };

  // Switch User Profile
  const switchUser = (role) => {
    setUserRole(role);
    localStorage.setItem(STORAGE_KEYS.USER_ROLE, role);
  };

  // Open Document in Immersive Reader with dynamically minted SuperShelf token
  const openInReader = async (doc, course = null) => {
    if (!doc) return;
    setActiveReaderDoc(doc);
    setActiveReaderCourse(course);
    setActiveView('reader');

    // Generate reader watermark
    const watermarkText = `${currentUser.name} (${currentUser.id}) • ${course ? course.code : 'LMS'} • ${new Date().toLocaleDateString()}`;

    // If doc is private or needs token, mint token with API key
    setIsMintingToken(true);
    try {
      const tokenResult = await SuperShelfService.generateViewingToken({
        documentId: doc.id,
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        useProxy: config.useProxy,
        userEmail: currentUser.email,
        watermarkText: doc.settings?.watermark?.enabled ? watermarkText : '',
        expiresInSeconds: config.tokenTtlSeconds || 86400,
        allowDownload: Boolean(doc.settings?.allowDownload),
        allowPrint: Boolean(doc.settings?.allowPrint),
      });

      setActiveToken(tokenResult.token);
      setActiveTokenDetails(tokenResult);
      if (tokenResult.isSimulated) {
        setApiError((prev) => prev?.source === 'documents' ? prev : {
          source: 'token',
          status: tokenResult.status,
          detail: tokenResult.error,
          ...describeApiError({ status: tokenResult.status, message: tokenResult.error, source: 'token', apiKey: config.apiKey, baseUrl: config.baseUrl, viaProxy: config.useProxy }),
        });
      } else {
        setApiError((prev) => (prev?.source === 'token' ? null : prev));
      }
    } catch (err) {
      console.error('Failed to generate viewing token', err);
    } finally {
      setIsMintingToken(false);
    }

    // Initialize reading progress entry if missing
    setReadingProgress((prev) => {
      const existing = prev[doc.id] || { currentPage: 1, secondsSpent: 0, notes: '' };
      return {
        ...prev,
        [doc.id]: {
          ...existing,
          totalPages: doc.numPages || 1,
          lastRead: new Date().toISOString(),
        },
      };
    });
  };

  // Update reading progress
  const updateProgress = (docId, updates) => {
    setReadingProgress((prev) => {
      const current = prev[docId] || {};
      const updated = { ...current, ...updates, lastRead: new Date().toISOString() };
      return { ...prev, [docId]: updated };
    });
  };

  // Update course module completion
  const toggleModuleComplete = (courseId, moduleId) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== courseId) return c;
        const updatedModules = c.modules.map((m) =>
          m.id === moduleId ? { ...m, isComplete: !m.isComplete } : m
        );
        const completedCount = updatedModules.filter((m) => m.isComplete).length;
        const progress = Math.round((completedCount / updatedModules.length) * 100);
        return { ...c, modules: updatedModules, progress };
      })
    );
  };

  // Update Config Helper
  const updateConfig = (updates) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  };

  const value = {
    config,
    updateConfig,
    currentUser,
    userRole,
    switchUser,
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    documents,
    loadingDocs,
    docsError,
    apiError,
    dismissApiError: () => setApiError(null),
    isLiveConnection,
    connectionStatus,
    refreshDocuments,
    testConnection,
    activeReaderDoc,
    activeReaderCourse,
    activeToken,
    activeTokenDetails,
    isMintingToken,
    openInReader,
    courses,
    toggleModuleComplete,
    readingProgress,
    updateProgress,
    apiLogs,
    clearApiLogs: () => setApiLogs([]),
  };

  return <LmsContext.Provider value={value}>{children}</LmsContext.Provider>;
}

export function useLms() {
  const context = useContext(LmsContext);
  if (!context) throw new Error('useLms must be used within an LmsProvider');
  return context;
}
