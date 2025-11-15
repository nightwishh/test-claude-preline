import { createClient, SupabaseClient } from "@supabase/supabase-js";

// These values will be replaced by backend during template copy
const SUPABASE_URL = "https://pygdqprbhpbyjdrpxapv.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB5Z2RxcHJiaHBieWpkcnB4YXB2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2NTUxNjgsImV4cCI6MjA3NzIzMTE2OH0.oWYKt9Lb6q4nIdqHijb8u4diRwLog3mRjRB9ppb0rGc";
const SITE_ID = "1122d98f-f92a-4ff8-9dbd-63e55c8ce304";
const SITE_SECRET = "f040d6f4-2ba4-4f60-8ff1-915508daf6d7";

type SiteCtx = { token: string; exp: number };

type FetchInput = RequestInfo | URL;

type FetchInit = RequestInit | undefined;

const nativeFetch = globalThis.fetch.bind(globalThis);

let sb: SupabaseClient | null = null;
let ctx: SiteCtx | null = null;
let refreshPromise: Promise<SiteCtx> | null = null;
const globalHeaders: Record<string, string> = { apikey: ANON_KEY };

const STORAGE_KEY = 'site_auth_token';

const expSoon = (exp: number, skewSec = 60) => Date.now() / 1000 > exp - skewSec;

function loadTokenFromStorage(): SiteCtx | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    
    const parsed: SiteCtx = JSON.parse(stored);
    // Check if token is still valid
    if (expSoon(parsed.exp)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    
    return parsed;
  } catch {
    return null;
  }
}

function saveTokenToStorage(ctx: SiteCtx): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ctx));
  } catch (error) {
    console.warn('Failed to save token to localStorage:', error);
  }
}

async function fetchSiteToken(): Promise<SiteCtx> {
  const response = await nativeFetch(`${SUPABASE_URL}/functions/v1/site-authenticator`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ANON_KEY}`,
      apikey: ANON_KEY,
    },
    body: JSON.stringify({ site_secret: SITE_SECRET }),
  });

  if (!response.ok) {
    throw new Error(`site-auth failed ${response.status}`);
  }

  const payload: { token: string; expires_at: string | number | Date } = await response.json();
  const expiresAt =
    typeof payload.expires_at === "number"
      ? payload.expires_at
      : Math.floor(new Date(payload.expires_at).getTime() / 1000);

  return { token: payload.token, exp: expiresAt };
}

async function ensureContext(force = false): Promise<SiteCtx> {
  // Try to use in-memory cache first
  if (!force && ctx && !expSoon(ctx.exp)) {
    return ctx;
  }

  // Try to load from localStorage if not in memory
  if (!force && !ctx) {
    const stored = loadTokenFromStorage();
    if (stored) {
      ctx = stored;
      globalHeaders.Authorization = `Bearer ${stored.token}`;
      return stored;
    }
  }

  // Need to fetch new token
  if (force || !refreshPromise) {
    refreshPromise = fetchSiteToken().then(next => {
      ctx = next;
      globalHeaders.Authorization = `Bearer ${next.token}`;
      saveTokenToStorage(next);
      
      // Force client recreation on token refresh to pick up new auth
      if (sb && force) {
        sb = null;
      }
      
      return next;
    }).finally(() => {
      refreshPromise = null;
    });
  }

  if (!refreshPromise) {
    throw new Error("site token refresh unexpectedly cancelled");
  }

  return refreshPromise;
}

const authorizedFetch: typeof fetch = async (input: FetchInput, init?: FetchInit) => {
  // First, ensure we have a valid token (from cache or fetch)
  const current = await ensureContext();
  const headers = new Headers(init?.headers ?? {});
  headers.set("Authorization", `Bearer ${current.token}`);
  
  // Ensure Content-Type is set for POST/PUT/PATCH with body
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response = await nativeFetch(input, { ...init, headers });

  // Only if we get 401/403, then force refresh and retry
  if (response.status === 401 || response.status === 403) {
    console.log('Token expired or unauthorized, refreshing...');
    const refreshed = await ensureContext(true);
    headers.set("Authorization", `Bearer ${refreshed.token}`);
    response = await nativeFetch(input, { ...init, headers });
  }

  return response;
};

/** Returns an authed Supabase client and the env-provided siteId. */
export async function getSiteClient(): Promise<{ sb: SupabaseClient; siteId: string }> {
  // Ensure we have a valid token before proceeding
  const currentCtx = await ensureContext();

  if (!sb) {
    sb = createClient(SUPABASE_URL, ANON_KEY, {
      global: {
        fetch: authorizedFetch,
        headers: globalHeaders,
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return { sb, siteId: SITE_ID };
}
