export const GOOGLE_CSE_ID = '45e99645362094a08';
export const GOOGLE_CSE_SCRIPT_SRC = `https://cse.google.com/cse.js?cx=${GOOGLE_CSE_ID}`;

export interface GoogleCseElementInstance {
  execute: (query: string) => void;
  clearAllResults: () => void;
  getInputQuery?: () => string;
}

export interface GoogleCseRenderConfig {
  div: HTMLElement | string;
  tag: 'search' | 'searchbox' | 'searchbox-only' | 'searchresults' | 'searchresults-only';
  gname?: string;
  attributes?: Record<string, string | boolean | number>;
}

interface GoogleCseApi {
  render: (config: GoogleCseRenderConfig) => void;
  getElement: (gname: string) => GoogleCseElementInstance | null;
  getAllElements?: () => Record<string, GoogleCseElementInstance>;
}

declare global {
  interface Window {
    __gcse?: {
      parsetags?: 'onload' | 'explicit';
      callback?: () => void;
    };
    google?: {
      search?: {
        cse?: {
          element?: GoogleCseApi;
        };
      };
    };
  }
}

let loadPromise: Promise<GoogleCseApi> | null = null;

function getExistingCseApi(): GoogleCseApi | null {
  return window.google?.search?.cse?.element ?? null;
}

/**
 * Safely loads the official Google Programmable Search script once per SPA session
 * using `parsetags: 'explicit'` so React/SPA remounts can render and execute queries cleanly.
 */
export function loadGoogleCseScript(): Promise<GoogleCseApi> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Programmable Search requires a browser environment.'));
  }

  const readyApi = getExistingCseApi();
  if (readyApi) {
    return Promise.resolve(readyApi);
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise<GoogleCseApi>((resolve, reject) => {
    let settled = false;
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;

    const cleanup = () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (timeoutTimer !== null) window.clearTimeout(timeoutTimer);
      pollTimer = null;
      timeoutTimer = null;
    };

    const finish = (api: GoogleCseApi) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(api);
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      loadPromise = null;
      reject(err);
    };

    const checkReady = () => {
      const api = getExistingCseApi();
      if (api) {
        finish(api);
      }
    };

    // Configure explicit tag parsing BEFORE loading cse.js so SPA mounts stay in full control
    const previousCallback = window.__gcse?.callback;
    window.__gcse = {
      ...(window.__gcse ?? {}),
      parsetags: 'explicit',
      callback: () => {
        try {
          previousCallback?.();
        } catch {
          // Ignore any external callback error
        }
        checkReady();
      },
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-gd-cse="${GOOGLE_CSE_ID}"], script[src*="cse.google.com/cse.js"]`
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = GOOGLE_CSE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.dataset.gdCse = GOOGLE_CSE_ID;
      script.onerror = () => {
        fail(new Error('Unable to load Google Programmable Search script. Check your network connection.'));
      };
      document.head.appendChild(script);
    }

    // Fallback poll in case the script already fired before callback registration
    pollTimer = window.setInterval(checkReady, 80);
    timeoutTimer = window.setTimeout(() => {
      const api = getExistingCseApi();
      if (api) {
        finish(api);
      } else {
        fail(new Error('Timed out while initializing Google Programmable Search.'));
      }
    }, 15_000);
  });

  return loadPromise;
}
