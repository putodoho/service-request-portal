import { expect } from 'vitest';
import * as matchers from 'vitest-axe/matchers';

// vitest-axe@0.1.0 ships type augmentation for an older Vitest matcher
// API; Vitest 4 merges custom matchers through @vitest/expect's
// `Matchers<T>` interface instead, so it is augmented directly here.
expect.extend(matchers);
