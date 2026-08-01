import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '../mocks/server';
import { resetDb } from '../mocks/db';

// Debounced UI + slower machines/CI runners need more headroom than the
// 1s default before async queries (findBy*, waitFor) give up.
configure({ asyncUtilTimeout: 3000 });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  // With `globals: false`, Testing Library cannot auto-register its cleanup.
  cleanup();
  server.resetHandlers();
  resetDb();
});

afterAll(() => server.close());
