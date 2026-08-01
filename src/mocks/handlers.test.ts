import { describe, expect, it } from 'vitest';
import type {
  ProblemDetails,
  ServiceRequest,
  ServiceRequestPage,
  ValidationProblemDetails,
} from '../types/domain';

/**
 * Contract tests: exercise the MSW handlers through real fetch calls,
 * asserting the behaviours defined in api/openapi.yaml.
 */

const AUTH = { Authorization: 'Bearer test-token' };
const JSON_HEADERS = { ...AUTH, 'Content-Type': 'application/json' };

const VALID_CREATE = {
  title: 'Unable to access customer portal',
  description: 'The customer receives "Account locked" after signing in.',
  category: 'Access',
  priority: 'HIGH',
  requesterName: 'Example Customer',
  requesterEmail: 'customer@example.com',
};

describe('GET /api/requests', () => {
  it('returns 401 problem+json without a bearer token', async () => {
    const res = await fetch('/api/requests');
    expect(res.status).toBe(401);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    expect(res.headers.get('WWW-Authenticate')).toContain('Bearer');
    const body = (await res.json()) as ProblemDetails;
    expect(body.title).toBe('Unauthorized');
    expect(body.traceId).toBeTruthy();
  });

  it('paginates with defaults (page 1, pageSize 10, newest first)', async () => {
    const res = await fetch('/api/requests', { headers: AUTH });
    expect(res.status).toBe(200);
    const page = (await res.json()) as ServiceRequestPage;
    expect(page.page).toBe(1);
    expect(page.pageSize).toBe(10);
    expect(page.total).toBe(45);
    expect(page.totalPages).toBe(5);
    expect(page.items).toHaveLength(10);
    const [first, second] = [page.items[0]!, page.items[1]!];
    expect(first.createdAt >= second.createdAt).toBe(true);
  });

  it('filters by status and priority combined', async () => {
    const res = await fetch('/api/requests?status=OPEN&priority=HIGH&pageSize=100', {
      headers: AUTH,
    });
    const page = (await res.json()) as ServiceRequestPage;
    expect(page.items.length).toBeGreaterThan(0);
    for (const item of page.items) {
      expect(item.status).toBe('OPEN');
      expect(item.priority).toBe('HIGH');
    }
  });

  it('searches case-insensitively on title or requester name', async () => {
    const res = await fetch('/api/requests?search=alice&pageSize=100', {
      headers: AUTH,
    });
    const page = (await res.json()) as ServiceRequestPage;
    expect(page.items.length).toBeGreaterThan(0);
    for (const item of page.items) {
      const haystack = `${item.title} ${item.requesterName}`.toLowerCase();
      expect(haystack).toContain('alice');
    }
  });

  it('returns an empty page shape when nothing matches', async () => {
    const res = await fetch('/api/requests?search=zzz-no-match', { headers: AUTH });
    const page = (await res.json()) as ServiceRequestPage;
    expect(page).toEqual({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
    });
  });

  it('rejects unknown query parameters with 400', async () => {
    const res = await fetch('/api/requests?foo=bar', { headers: AUTH });
    expect(res.status).toBe(400);
    const body = (await res.json()) as ProblemDetails;
    expect(body.detail).toContain("'foo'");
  });

  it('rejects out-of-range pageSize with 400', async () => {
    const res = await fetch('/api/requests?pageSize=101', { headers: AUTH });
    expect(res.status).toBe(400);
  });

  it('sorts by priority ascending and descending', async () => {
    const asc = (await (
      await fetch('/api/requests?sort=priority&pageSize=100', { headers: AUTH })
    ).json()) as ServiceRequestPage;
    expect(asc.items[0]!.priority).toBe('LOW');
    expect(asc.items.at(-1)?.priority).toBe('CRITICAL');

    const desc = (await (
      await fetch('/api/requests?sort=-priority&pageSize=100', { headers: AUTH })
    ).json()) as ServiceRequestPage;
    expect(desc.items[0]!.priority).toBe('CRITICAL');
  });
});

describe('POST /api/requests', () => {
  it('creates a request with server-assigned fields and Location header', async () => {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(VALID_CREATE),
    });
    expect(res.status).toBe(201);
    const created = (await res.json()) as ServiceRequest;
    expect(created.id).toMatch(/^REQ-\d{4,}$/);
    expect(created.status).toBe('OPEN');
    expect(created.version).toBe(1);
    expect(res.headers.get('Location')).toBe(`/api/requests/${created.id}`);
  });

  it('returns 422 with per-field errors for invalid input', async () => {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...VALID_CREATE, title: 'Hi', requesterEmail: 'nope' }),
    });
    expect(res.status).toBe(422);
    const body = (await res.json()) as ValidationProblemDetails;
    expect(body.errors.title?.[0]).toContain('at least 3 characters');
    expect(body.errors.requesterEmail?.[0]).toContain('valid email');
  });

  it('rejects unknown body fields (additionalProperties: false)', async () => {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...VALID_CREATE, status: 'CLOSED' }),
    });
    expect(res.status).toBe(422);
    const body = (await res.json()) as ValidationProblemDetails;
    expect(body.errors.status?.[0]).toContain('not allowed');
  });
});

describe('GET /api/requests/:id', () => {
  it('returns the request when it exists', async () => {
    const res = await fetch('/api/requests/REQ-1001', { headers: AUTH });
    expect(res.status).toBe(200);
    const body = (await res.json()) as ServiceRequest;
    expect(body.id).toBe('REQ-1001');
  });

  it('returns 404 problem+json when it does not', async () => {
    const res = await fetch('/api/requests/REQ-9999', { headers: AUTH });
    expect(res.status).toBe(404);
    const body = (await res.json()) as ProblemDetails;
    expect(body.detail).toContain('REQ-9999');
  });
});

describe('PATCH /api/requests/:id/status', () => {
  async function getRequest(id: string): Promise<ServiceRequest> {
    return (await (
      await fetch(`/api/requests/${id}`, { headers: AUTH })
    ).json()) as ServiceRequest;
  }

  async function findByStatus(status: string): Promise<ServiceRequest> {
    const page = (await (
      await fetch(`/api/requests?status=${status}&pageSize=100`, { headers: AUTH })
    ).json()) as ServiceRequestPage;
    return page.items[0]!;
  }

  it('applies a valid transition and increments the version', async () => {
    const open = await findByStatus('OPEN');
    const res = await fetch(`/api/requests/${open.id}/status`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify({ status: 'IN_PROGRESS', version: open.version }),
    });
    expect(res.status).toBe(200);
    const updated = (await res.json()) as ServiceRequest;
    expect(updated.status).toBe('IN_PROGRESS');
    expect(updated.version).toBe(open.version + 1);

    const persisted = await getRequest(open.id);
    expect(persisted.status).toBe('IN_PROGRESS');
  });

  it('returns 409 on a stale version (optimistic concurrency)', async () => {
    const open = await findByStatus('OPEN');
    const res = await fetch(`/api/requests/${open.id}/status`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify({ status: 'IN_PROGRESS', version: open.version + 10 }),
    });
    expect(res.status).toBe(409);
    const body = (await res.json()) as ProblemDetails;
    expect(body.title).toBe('Update conflict');
  });

  it('returns 422 for an invalid transition (CLOSED is terminal)', async () => {
    const closed = await findByStatus('CLOSED');
    const res = await fetch(`/api/requests/${closed.id}/status`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify({ status: 'IN_PROGRESS', version: closed.version }),
    });
    expect(res.status).toBe(422);
    const body = (await res.json()) as ValidationProblemDetails;
    expect(body.errors.status?.[0]).toContain('not allowed');
  });

  it('returns 422 when the note exceeds 500 characters', async () => {
    const open = await findByStatus('OPEN');
    const res = await fetch(`/api/requests/${open.id}/status`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        status: 'IN_PROGRESS',
        version: open.version,
        note: 'x'.repeat(501),
      }),
    });
    expect(res.status).toBe(422);
  });
});
