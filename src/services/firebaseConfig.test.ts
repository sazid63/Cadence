import test from 'node:test';
import assert from 'node:assert/strict';
import { readFirebaseConfig } from './firebaseConfig.ts';

const webConfig = {
  VITE_FIREBASE_API_KEY: 'fixture-browser-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'example.invalid',
  VITE_FIREBASE_PROJECT_ID: 'fixture-project',
  VITE_FIREBASE_APP_ID: 'fixture-app',
};

test('missing or blank web settings disable cloud mode', () => {
  assert.equal(readFirebaseConfig({}), null);
  assert.equal(readFirebaseConfig({ ...webConfig, VITE_FIREBASE_API_KEY: ' ' }), null);
  assert.equal(readFirebaseConfig({ ...webConfig, VITE_FIREBASE_AUTH_DOMAIN: 42 }), null);
});

test('only supported client settings are passed to Firebase', () => {
  const config = readFirebaseConfig({ ...webConfig, GEMINI_API_KEY: 'unused-fixture' });
  assert.deepEqual(config, {
    options: {
      apiKey: 'fixture-browser-key', authDomain: 'example.invalid',
      projectId: 'fixture-project', appId: 'fixture-app',
    },
    databaseId: '(default)',
  });
});

test('a supplied Firestore database ID is kept', () => {
  assert.equal(readFirebaseConfig({
    ...webConfig,
    VITE_FIRESTORE_DATABASE_ID: ' cadence ',
  })?.databaseId, 'cadence');
});
