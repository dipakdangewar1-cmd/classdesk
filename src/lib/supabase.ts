import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { TableCheckResult } from '../types';
import { REQUIRED_TABLES } from './constants';

const STORAGE_KEY_URL = 'classdesk_supabase_url';
const STORAGE_KEY_KEY = 'classdesk_supabase_anon_key';

function isValidUrl(value: string | undefined | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes('[PASTE') || trimmed.includes('YOUR_SUPABASE')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidAnonKey(value: string | undefined | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return Boolean(
    trimmed &&
      trimmed.length >= 20 &&
      !trimmed.includes('[PASTE') &&
      !trimmed.includes('YOUR_SUPABASE')
  );
}

export interface SupabaseCredentials {
  url: string;
  anonKey: string;
  source: 'env' | 'saved' | 'none';
}

export function getSavedSupabaseCredentials(): SupabaseCredentials {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (isValidUrl(envUrl) && isValidAnonKey(envKey)) {
    return { url: envUrl.trim().replace(/\/$/, ''), anonKey: envKey.trim(), source: 'env' };
  }

  try {
    const localUrl = localStorage.getItem(STORAGE_KEY_URL);
    const localKey = localStorage.getItem(STORAGE_KEY_KEY);
    if (isValidUrl(localUrl) && isValidAnonKey(localKey)) {
      return {
        url: localUrl.trim().replace(/\/$/, ''),
        anonKey: localKey.trim(),
        source: 'saved',
      };
    }
  } catch {
    // ignore storage errors
  }

  return { url: '', anonKey: '', source: 'none' };
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const creds = getSavedSupabaseCredentials();
  if (!creds.url || !creds.anonKey) {
    cachedClient = null;
    cachedSignature = '';
    return null;
  }
  const sig = `${creds.url}|${creds.anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }
  cachedClient = createClient(creds.url, creds.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedSignature = sig;
  return cachedClient;
}

export function saveSupabaseCredentials(url: string, anonKey: string): void {
  const cleanUrl = url.trim().replace(/\/$/, '');
  const cleanKey = anonKey.trim();
  if (!isValidUrl(cleanUrl)) {
    throw new Error('Please enter a valid Supabase project URL (https://xxxx.supabase.co).');
  }
  if (!isValidAnonKey(cleanKey)) {
    throw new Error('Please enter a valid Supabase Anon / Publishable Key.');
  }
  localStorage.setItem(STORAGE_KEY_URL, cleanUrl);
  localStorage.setItem(STORAGE_KEY_KEY, cleanKey);
  cachedClient = null;
  cachedSignature = '';
}

export function clearSupabaseCredentials(): void {
  localStorage.removeItem(STORAGE_KEY_URL);
  localStorage.removeItem(STORAGE_KEY_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export function getSupabaseSqlEditorUrl(customUrl?: string): string {
  const url = customUrl || getSavedSupabaseCredentials().url;
  const match = url.match(/https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
  if (match?.[1]) {
    return `https://supabase.com/dashboard/project/${match[1]}/sql/new`;
  }
  return 'https://supabase.com/dashboard/project/_/sql/new';
}

export async function checkSupabaseTables(): Promise<TableCheckResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      connected: false,
      configured: false,
      missingTables: [...REQUIRED_TABLES],
      existingTables: [],
      errorMessage: null,
    };
  }

  const missingTables: string[] = [];
  const existingTables: string[] = [];
  let fatalError: string | null = null;

  for (const table of REQUIRED_TABLES) {
    try {
      const { error } = await client.from(table).select('*', { count: 'exact', head: true }).limit(1);
      if (error) {
        const msg = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();
        if (
          error.code === '42P01' ||
          error.code === 'PGRST205' ||
          msg.includes('does not exist') ||
          msg.includes('could not find the table') ||
          msg.includes('schema cache')
        ) {
          missingTables.push(table);
        } else if (
          msg.includes('failed to fetch') ||
          msg.includes('invalid api key') ||
          msg.includes('jwt')
        ) {
          fatalError = error.message || 'Unable to authenticate with Supabase. Check your URL and Anon Key.';
          missingTables.push(table);
          break;
        } else {
          // RLS permission denied still confirms the table exists
          existingTables.push(table);
        }
      } else {
        existingTables.push(table);
      }
    } catch (err) {
      fatalError = err instanceof Error ? err.message : 'Network error reaching Supabase.';
      missingTables.push(table);
      break;
    }
  }

  return {
    connected: !fatalError && missingTables.length === 0,
    configured: true,
    missingTables,
    existingTables,
    errorMessage: fatalError,
  };
}
