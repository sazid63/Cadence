// These are public Firebase web settings, not server-side secrets.
export function readFirebaseConfig(env: Record<string, unknown>) {
  const get = (name: string) => typeof env[name] === 'string' ? env[name].trim() : '';
  const apiKey = get('VITE_FIREBASE_API_KEY');
  const authDomain = get('VITE_FIREBASE_AUTH_DOMAIN');
  const projectId = get('VITE_FIREBASE_PROJECT_ID');
  const appId = get('VITE_FIREBASE_APP_ID');
  if (!apiKey || !authDomain || !projectId || !appId) return null;

  return {
    options: { apiKey, authDomain, projectId, appId },
    databaseId: get('VITE_FIRESTORE_DATABASE_ID') || '(default)',
  };
}
