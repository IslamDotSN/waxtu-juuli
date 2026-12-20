import { describe, expect, it } from '@jest/globals';

import { enqueueOp, isPermanentFailure, Op } from '../src/lib/outbox';

describe('enqueueOp', () => {
  it('garde seulement le dernier changement pour une même prière', () => {
    let q: Op[] = [];
    q = enqueueOp(q, { method: 'PUT', path: '/api/prayer-logs/2026-12-19/fadjr', body: { status: 'late' } });
    q = enqueueOp(q, { method: 'PUT', path: '/api/settings', body: {} });
    q = enqueueOp(q, { method: 'DELETE', path: '/api/prayer-logs/2026-12-19/fadjr' });
    expect(q).toEqual([
      { method: 'PUT', path: '/api/settings', body: {} },
      { method: 'DELETE', path: '/api/prayer-logs/2026-12-19/fadjr' },
    ]);
  });
});

describe('isPermanentFailure', () => {
  it('abandonne une donnée refusée, réessaie le reste', () => {
    expect(isPermanentFailure(400)).toBe(true);
    expect(isPermanentFailure(404)).toBe(true);
    for (const s of [0, 401, 403, 408, 429, 500, 503]) expect(isPermanentFailure(s)).toBe(false);
  });
});
