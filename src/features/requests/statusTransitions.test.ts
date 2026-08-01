import { describe, expect, it } from 'vitest';
import {
  allowedTransitions,
  canTransition,
  STATUS_LABELS,
} from './statusTransitions';

describe('status transitions (API contract)', () => {
  it('OPEN can move to IN_PROGRESS or CLOSED only', () => {
    expect(allowedTransitions('OPEN')).toEqual(['IN_PROGRESS', 'CLOSED']);
  });

  it('IN_PROGRESS can move to RESOLVED or back to OPEN', () => {
    expect(allowedTransitions('IN_PROGRESS')).toEqual(['RESOLVED', 'OPEN']);
  });

  it('RESOLVED can move to CLOSED or back to IN_PROGRESS', () => {
    expect(allowedTransitions('RESOLVED')).toEqual(['CLOSED', 'IN_PROGRESS']);
  });

  it('CLOSED is terminal', () => {
    expect(allowedTransitions('CLOSED')).toEqual([]);
    expect(canTransition('CLOSED', 'OPEN')).toBe(false);
    expect(canTransition('CLOSED', 'IN_PROGRESS')).toBe(false);
  });

  it('rejects invalid transitions', () => {
    expect(canTransition('OPEN', 'RESOLVED')).toBe(false);
    expect(canTransition('RESOLVED', 'OPEN')).toBe(false);
  });

  it('has a human-readable label for every status', () => {
    expect(STATUS_LABELS.IN_PROGRESS).toBe('In Progress');
    expect(Object.keys(STATUS_LABELS)).toHaveLength(4);
  });
});
