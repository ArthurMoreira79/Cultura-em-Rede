import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

// Carrega .env da raiz do monorepo e/ou de apps/api/.env
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'media';

export function supabaseConfigReady() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

function assertConfig() {
  if (!supabaseConfigReady()) {
    const err = new Error(
      'Variáveis SUPABASE_URL e SUPABASE_ANON_KEY não configuradas. Copie .env.example para .env e preencha com os dados do projeto Supabase.'
    );
    err.status = 503;
    throw err;
  }
}

export function getAnonClient() {
  assertConfig();
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function getUserClient(accessToken) {
  assertConfig();
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    },
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function getAdminClient() {
  assertConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return null;
  return createClient(process.env.SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
