export function getSupabaseConfig(url?: string, anonKey?: string): {
  configured: boolean;
  missing: string[];
  error: string;
};
