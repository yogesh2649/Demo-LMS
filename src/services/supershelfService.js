import { MOCK_SUPERSHELF_DOCUMENTS } from '../constants';

// In-memory request log listener
const logListeners = new Set();

export function onApiLog(callback) {
  logListeners.add(callback);
  return () => logListeners.delete(callback);
}

function notifyLog(logEntry) {
  logListeners.forEach((fn) => {
    try {
      fn(logEntry);
    } catch (e) {
      console.error('Error in log listener:', e);
    }
  });
}

/**
 * Turns a failed SuperShelf call into something a person can act on.
 * source: 'documents' (GET /documents) or 'token' (POST /tokens/generate)
 */
export function describeApiError({ status, message, source = 'documents', apiKey, baseUrl, viaProxy = true }) {
  const what = source === 'token' ? 'create a viewing token' : 'load documents';
  const keySetting = viaProxy
    ? "SUPERSHELF_API_KEY (in .env locally, or in the Vercel project's Environment Variables)"
    : `VITE_SUPERSHELF_API_KEY in .env${apiKey ? ` (starts ${apiKey.slice(0, 16)}…)` : ''}`;
  const server = baseUrl || 'http://localhost:4000';
  if ((viaProxy && status === 503 && /SUPERSHELF_API_KEY/.test(message || '')) || (!viaProxy && !apiKey)) {
    return {
      title: 'No SuperShelf API key is set',
      hint: `Set ${keySetting}, then restart or redeploy the LMS.`,
    };
  }
  if (status === 401) {
    return {
      title: 'SuperShelf rejected the API key (401)',
      hint: `The SuperShelf server at ${server} does not recognise the key in ${keySetting}. ` +
        "Keys only work on the server they were created on: create the key in that server's dashboard, " +
        'or point SUPERSHELF_BASE_URL / VITE_SUPERSHELF_BASE_URL at the server you made it on.',
    };
  }
  if (status === 403) {
    const perm = source === 'token' ? 'Create viewing tokens' : 'Read documents';
    return {
      title: `The API key is missing a permission (403)`,
      hint: `Could not ${what}. In the SuperShelf dashboard, open the key's Permissions and turn on "${perm}".`,
    };
  }
  if (status === 404 && source === 'token') {
    return {
      title: 'Document not found in SuperShelf (404)',
      hint: 'This document is not in your SuperShelf organization, so no viewing token could be created.',
    };
  }
  if (!status || (viaProxy && status === 502)) {
    return {
      title: "Can't reach the SuperShelf server",
      hint: `Could not ${what}. Check that SuperShelf is running at ${baseUrl || 'http://localhost:4000'}.`,
    };
  }
  return {
    title: `SuperShelf returned HTTP ${status}`,
    hint: `Could not ${what}.`,
  };
}

/** The API key header — only for direct calls. Through the proxy the server adds it. */
function apiKeyHeader(apiKey, useProxy) {
  return !useProxy && apiKey ? { 'x-api-key': apiKey } : {};
}
function apiKeyLog(apiKey, useProxy) {
  if (useProxy) return 'added by LMS proxy';
  return apiKey ? `${apiKey.slice(0, 12)}...` : 'None';
}

/**
 * SuperShelf API Client for LMS
 */
export const SuperShelfService = {
  /**
   * Determine target URL: either through Vite dev proxy (to prevent CORS) or direct
   */
  resolveUrl(path, baseUrl = 'http://localhost:4000', useProxy = true) {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    // The LMS's own server (Vite dev/preview, or the Vercel function) serves
    // /supershelf-proxy and adds the API key there.
    if (useProxy) {
      return `/supershelf-proxy${cleanPath}`;
    }
    const cleanBase = baseUrl.replace(/\/+$/, '');
    return `${cleanBase}${cleanPath}`;
  },

  /**
   * Fetch all documents from SuperShelf using the organization API key
   * Target endpoint: GET /api/v1/documents
   * Required Scope: documents:read
   */
  async fetchDocuments({ apiKey, baseUrl = 'http://localhost:4000', useProxy = true, fallbackToMock = true }) {
    const startTime = performance.now();
    const endpoint = '/api/v1/documents';
    const targetUrl = this.resolveUrl(endpoint, baseUrl, useProxy);

    const logEntry = {
      id: 'req_' + Math.random().toString(36).slice(2, 9),
      timestamp: new Date().toISOString(),
      method: 'GET',
      endpoint,
      url: targetUrl,
      headers: {
        'x-api-key': apiKeyLog(apiKey, useProxy),
        'Accept': 'application/json',
      },
    };

    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          ...apiKeyHeader(apiKey, useProxy),
          'Accept': 'application/json',
        },
      });

      const duration = Math.round(performance.now() - startTime);
      logEntry.durationMs = duration;
      logEntry.status = response.status;
      logEntry.statusText = response.statusText;

      const data = await response.json().catch(() => null);
      logEntry.response = data;
      notifyLog(logEntry);

      if (!response.ok) {
        const errorMsg = data?.error || `SuperShelf returned HTTP ${response.status} (${response.statusText})`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.code = data?.code;

        if (fallbackToMock) {
          console.warn(`[SuperShelf API] Live fetch failed (${errorMsg}), falling back to demonstration documents.`);
          return {
            success: true,
            isMock: true,
            warning: errorMsg,
            error: errorMsg,
            status: response.status,
            documents: MOCK_SUPERSHELF_DOCUMENTS,
            durationMs: duration,
          };
        }
        throw error;
      }

      return {
        success: true,
        isMock: false,
        documents: data.documents || [],
        durationMs: duration,
      };
    } catch (err) {
      const duration = Math.round(performance.now() - startTime);
      logEntry.durationMs = duration;
      logEntry.status = logEntry.status || 0;
      logEntry.error = err.message || 'Network connection failed';
      notifyLog(logEntry);

      if (fallbackToMock) {
        console.warn(`[SuperShelf API] Network fetch failed (${err.message}), using cached/mock documents.`);
        return {
          success: true,
          isMock: true,
          warning: `Live server unreachable (${err.message}). Displaying LMS SuperShelf cached library.`,
          error: err.message,
          status: err.status || 0,
          documents: MOCK_SUPERSHELF_DOCUMENTS,
          durationMs: duration,
        };
      }
      throw err;
    }
  },

  /**
   * Fetch specific document metadata
   * Target endpoint: GET /api/v1/documents/:id
   */
  async getDocument({ documentId, apiKey, baseUrl = 'http://localhost:4000', useProxy = true }) {
    const startTime = performance.now();
    const endpoint = `/api/v1/documents/${documentId}`;
    const targetUrl = this.resolveUrl(endpoint, baseUrl, useProxy);

    const logEntry = {
      id: 'req_' + Math.random().toString(36).slice(2, 9),
      timestamp: new Date().toISOString(),
      method: 'GET',
      endpoint,
      url: targetUrl,
      headers: {
        'x-api-key': apiKeyLog(apiKey, useProxy),
      },
    };

    try {
      const res = await fetch(targetUrl, {
        headers: { ...apiKeyHeader(apiKey, useProxy), 'Accept': 'application/json' },
      });
      const duration = Math.round(performance.now() - startTime);
      logEntry.durationMs = duration;
      logEntry.status = res.status;
      const data = await res.json().catch(() => null);
      logEntry.response = data;
      notifyLog(logEntry);

      if (!res.ok) throw new Error(data?.error || `Failed with HTTP ${res.status}`);
      return data.document;
    } catch (err) {
      const duration = Math.round(performance.now() - startTime);
      logEntry.durationMs = duration;
      logEntry.error = err.message;
      notifyLog(logEntry);
      // Fallback
      return MOCK_SUPERSHELF_DOCUMENTS.find((d) => d.id === documentId) || null;
    }
  },

  /**
   * Mint a cryptographically signed HMAC-SHA256 viewing token
   * Target endpoint: POST /api/v1/tokens/generate
   * Required Scope: tokens:create
   */
  async generateViewingToken({
    documentId,
    apiKey,
    baseUrl = 'http://localhost:4000',
    useProxy = true,
    userEmail = 'student@nexus.edu',
    watermarkText = 'LMS STUDENT ACCESS',
    expiresInSeconds = 86400,
    allowDownload = false,
    allowPrint = false,
  }) {
    const startTime = performance.now();
    const endpoint = '/api/v1/tokens/generate';
    const targetUrl = this.resolveUrl(endpoint, baseUrl, useProxy);

    const requestBody = {
      documentId,
      expiresInSeconds: Number(expiresInSeconds) || 86400,
      userEmail,
      watermarkText,
      allowDownload: Boolean(allowDownload),
      allowPrint: Boolean(allowPrint),
    };

    const logEntry = {
      id: 'req_' + Math.random().toString(36).slice(2, 9),
      timestamp: new Date().toISOString(),
      method: 'POST',
      endpoint,
      url: targetUrl,
      headers: {
        'x-api-key': apiKeyLog(apiKey, useProxy),
        'Content-Type': 'application/json',
      },
      body: requestBody,
    };

    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          ...apiKeyHeader(apiKey, useProxy),
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const duration = Math.round(performance.now() - startTime);
      logEntry.durationMs = duration;
      logEntry.status = response.status;
      const data = await response.json().catch(() => null);
      logEntry.response = data;
      notifyLog(logEntry);

      if (!response.ok) {
        const tokenErr = new Error(data?.error || `SuperShelf returned ${response.status}: ${response.statusText}`);
        tokenErr.status = response.status;
        throw tokenErr;
      }

      return {
        success: true,
        token: data.token,
        documentId: data.documentId,
        expiresAt: data.expiresAt,
        permissions: data.permissions,
        durationMs: duration,
        isSimulated: false,
      };
    } catch (err) {
      const duration = Math.round(performance.now() - startTime);
      logEntry.durationMs = duration;
      logEntry.error = err.message;
      notifyLog(logEntry);

      // Generate a simulated token for offline/demo operation
      const mockPayload = btoa(JSON.stringify({
        docId: documentId,
        exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
        email: userEmail,
        wm: watermarkText,
        dl: allowDownload,
        pr: allowPrint,
        typ: 'sst_v1',
      })).replace(/=/g, '');
      const mockSig = 'simulated_' + Math.random().toString(36).slice(2, 18);
      const simulatedToken = `${mockPayload}.${mockSig}`;

      console.warn(`[SuperShelf Token] Live token generation failed (${err.message}). Using simulated LMS token.`);

      return {
        success: true,
        token: simulatedToken,
        documentId,
        expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
        permissions: { allowDownload, allowPrint },
        durationMs: duration,
        isSimulated: true,
        warning: `Generated local test token: ${err.message}`,
        error: err.message,
        status: err.status || 0,
      };
    }
  },

  /**
   * Health check and validation test for API Key
   */
  async testConnection({ apiKey, baseUrl = 'http://localhost:4000', useProxy = true }) {
    const startTime = performance.now();
    try {
      const docsRes = await this.fetchDocuments({
        apiKey,
        baseUrl,
        useProxy,
        fallbackToMock: false,
      });

      const duration = Math.round(performance.now() - startTime);
      return {
        connected: true,
        status: 'online',
        latencyMs: duration,
        documentCount: docsRes.documents.length,
        message: `Successfully connected to SuperShelf API (${docsRes.documents.length} documents indexed).`,
        scopes: ['documents:read', 'tokens:create'],
      };
    } catch (err) {
      const duration = Math.round(performance.now() - startTime);
      return {
        connected: false,
        status: 'error',
        latencyMs: duration,
        message: err.message || 'Could not connect to SuperShelf API',
        code: err.code || (err.status ? `HTTP_${err.status}` : 'ERR_NETWORK'),
      };
    }
  },

  /**
   * Build embed URL for supershelf viewer
   */
  getEmbedUrl(documentId, token, baseUrl = 'http://localhost:4000') {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${cleanBase}/embed/${documentId}${query}`;
  },

  /**
   * Build stream URL for direct PDF view
   */
  getViewUrl(documentId, token, baseUrl = 'http://localhost:4000', useProxy = true) {
    const path = `/api/v1/documents/${documentId}/view`;
    const targetUrl = this.resolveUrl(path, baseUrl, useProxy);
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${targetUrl}${query}`;
  },

  /**
   * Build universal SDK script tag URL
   */
  getSdkUrl(baseUrl = 'http://localhost:4000', useProxy = true) {
    return this.resolveUrl('/sdk/supershelf.js', baseUrl, useProxy);
  },
};
