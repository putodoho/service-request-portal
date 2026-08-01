import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '../mocks/server';
import { resetDb } from '../mocks/db';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  // With `globals: false`, Testing Library cannot auto-register its cleanup.
  cleanup();
  server.resetHandlers();
  resetDb();
});

afterAll(() => server.close());
