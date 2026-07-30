import { createClient } from '@supabase/supabase-js';
import jalaramBapaLogo from '../assets/jalaram_bapa.png';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  // Surfaced in the UI too (see Layout), but log it: a missing .env is the
  // single most common reason a fresh clone appears to do nothing.
  console.error(
    '[LOHANA] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set. ' +
      'Copy .env.example to .env and fill in your Supabase project credentials.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://unconfigured.supabase.co',
  supabaseAnonKey || 'unconfigured',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// Single source of truth for the community's name. Every screen, the
// privacy declaration and the export filenames read from here.
export const COMMUNITY_NAME = 'RAGHUVANSHI LOHANA SAMAJ, ANKLESHWAR';
export const COMMUNITY_SHORT_NAME = 'Raghuvanshi Lohana Samaj';
/** Prefix for downloaded report filenames — no spaces or punctuation. */
export const COMMUNITY_FILE_PREFIX = 'Raghuvanshi_Lohana_Samaj';

// Imported Vite bundled asset - resolves correctly on Vercel & native mobile builds
export const JALARAM_BAPA_IMAGE_URL = jalaramBapaLogo;
export const DEFAULT_AVATAR_URL = '/images/default_avatar.svg';
export const DEFAULT_BANNER_URL = '/images/event_banner.svg';

export const DECLARATION_TEXT = `
CONFIDENTIALITY & DATA USE DECLARATION — ${COMMUNITY_NAME}

1. PURPOSE OF DATA COLLECTION
All personal information collected through this Platform is collected exclusively for the purpose of community welfare, event coordination, medical assistance, and member directory services within ${COMMUNITY_NAME}.

2. CONFIDENTIALITY OBLIGATION
All information submitted to this Platform is strictly confidential and shall be used only for legitimate community purposes under our executive board oversight. The information shall not be shared with, sold to, or disclosed to any third party.

3. MEMBER CONSENT
By accepting this declaration, I consent to the collection, processing, and storage of my personal and family information for community welfare services.
`.trim();
