import { http, HttpResponse, type HttpResponseInit } from 'msw';
import type {
  CreateServiceRequest,
  ProblemDetails,
  ServiceRequest,
  ServiceRequestPage,
  ServiceRequestPriority,
  ServiceRequestStatus,
  UpdateServiceRequestStatus,
  ValidationProblemDetails,
} from '../types/domain';
import { canTransition } from '../features/requests/statusTransitions';
import { allRequests, findRequest, insertRequest, replaceRequest } from './db';

const API = '/api';

// ---------------------------------------------------------------------------
// problem+json helpers (RFC 7807, as defined in the contract)
// ---------------------------------------------------------------------------

function traceId(): string {
  return Math.random().toString(16).slice(2, 14).padEnd(12, '0');
}

function problem(
  status: number,
  title: string,
  detail: string,
  instance: string,
  extra?: Record<string, unknown>,
): Response {
  const body: ProblemDetails = {
    type: `https://api.example.test/problems/${title.toLowerCase().replace(/\s+/g, '-')}`,
    title,
    status,
    detail,
    instance,
    traceId: traceId(),
    ...extra,
  };
  const init: HttpResponseInit = {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  };
  if (status === 401) {
    init.headers = {
      ...init.headers,
      'WWW-Authenticate': 'Bearer realm="service-requests", error="invalid_token"',
    };
  }
  return HttpResponse.json(body, init);
}

function validationProblem(
  instance: string,
  errors: Record<string, string[]>,
  detail = 'The submitted service request contains invalid fields.',
): Response {
  const body: ValidationProblemDetails = {
    type: 'https://api.example.test/problems/validation-error',
    title: 'Validation failed',
    status: 422,
    detail,
    instance,
    traceId: traceId(),
    errors,
  };
  return HttpResponse.json(body, {
    status: 422,
    headers: { 'Content-Type': 'application/problem+json' },
  });
}

function unauthorized(request: Request, instance: string): Response | null {
  const auth = request.headers.get('Authorization');
  if (auth?.startsWith('Bearer ')) return null;
  return problem(
    401,
    'Unauthorized',
    'The access token is missing or has expired. Sign in again.',
    instance,
  );
}

// ---------------------------------------------------------------------------
// Query-string parsing for GET /requests
// ---------------------------------------------------------------------------

const KNOWN_PARAMS = new Set([
  'search',
  'status',
  'priority',
  'sort',
  'page',
  'pageSize',
]);
const STATUS_VALUES: readonly string[] = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];
const PRIORITY_VALUES: readonly string[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const SORT_VALUES: readonly string[] = [
  'createdAt',
  '-createdAt',
  'updatedAt',
  '-updatedAt',
  'priority',
  '-priority',
];
const PRIORITY_RANK: Record<ServiceRequestPriority, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  CRITICAL: 3,
};

interface ListQuery {
  search?: string;
  status?: ServiceRequestStatus;
  priority?: ServiceRequestPriority;
  sort: string;
  page: number;
  pageSize: number;
}

function parseListQuery(url: URL): ListQuery | { badRequest: string } {
  let unknownParam: string | undefined;
  url.searchParams.forEach((_value, key) => {
    if (!KNOWN_PARAMS.has(key)) unknownParam = key;
  });
  if (unknownParam !== undefined) {
    return { badRequest: `Unknown query parameter '${unknownParam}'.` };
  }
  const search = url.searchParams.get('search') ?? undefined;
  if (search !== undefined && search.length > 100) {
    return {
      badRequest: "Query parameter 'search' must be at most 100 characters.",
    };
  }
  const status = url.searchParams.get('status') ?? undefined;
  if (status !== undefined && !STATUS_VALUES.includes(status)) {
    return {
      badRequest: `Query parameter 'status' must be one of ${STATUS_VALUES.join(', ')}.`,
    };
  }
  const priority = url.searchParams.get('priority') ?? undefined;
  if (priority !== undefined && !PRIORITY_VALUES.includes(priority)) {
    return {
      badRequest: `Query parameter 'priority' must be one of ${PRIORITY_VALUES.join(', ')}.`,
    };
  }
  const sort = url.searchParams.get('sort') ?? '-createdAt';
  if (!SORT_VALUES.includes(sort)) {
    return {
      badRequest: `Query parameter 'sort' must be one of ${SORT_VALUES.join(', ')}.`,
    };
  }
  const page = Number(url.searchParams.get('page') ?? '1');
  if (!Number.isInteger(page) || page < 1) {
    return {
      badRequest:
        "Query parameter 'page' must be an integer greater than or equal to 1.",
    };
  }
  const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    return { badRequest: "Query parameter 'pageSize' must be between 1 and 100." };
  }
  return {
    search,
    status: status as ServiceRequestStatus | undefined,
    priority: priority as ServiceRequestPriority | undefined,
    sort,
    page,
    pageSize,
  };
}

function applyQuery(items: ServiceRequest[], q: ListQuery): ServiceRequestPage {
  let result = items;

  if (q.search) {
    const needle = q.search.toLowerCase();
    result = result.filter(
      (r) =>
        r.title.toLowerCase().includes(needle) ||
        r.requesterName.toLowerCase().includes(needle),
    );
  }
  if (q.status) result = result.filter((r) => r.status === q.status);
  if (q.priority) result = result.filter((r) => r.priority === q.priority);

  const desc = q.sort.startsWith('-');
  const field = (desc ? q.sort.slice(1) : q.sort) as
    'createdAt' | 'updatedAt' | 'priority';
  result = [...result].sort((a, b) => {
    const cmp =
      field === 'priority'
        ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
        : a[field].localeCompare(b[field]);
    return desc ? -cmp : cmp;
  });

  const total = result.length;
  const totalPages = Math.ceil(total / q.pageSize);
  const start = (q.page - 1) * q.pageSize;

  return {
    items: result.slice(start, start + q.pageSize),
    page: q.page,
    pageSize: q.pageSize,
    total,
    totalPages,
  };
}

// ---------------------------------------------------------------------------
// Body validation (mirrors the contract's schema constraints)
// ---------------------------------------------------------------------------

const CREATE_FIELDS = [
  'title',
  'description',
  'category',
  'priority',
  'requesterName',
  'requesterEmail',
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCreate(body: Record<string, unknown>): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const push = (field: string, msg: string) => {
    (errors[field] ??= []).push(msg);
  };

  for (const key of Object.keys(body)) {
    if (!(CREATE_FIELDS as readonly string[]).includes(key)) {
      push(key, `Unknown field '${key}' is not allowed.`);
    }
  }
  const str = (v: unknown): v is string => typeof v === 'string';

  const { title, description, category, priority, requesterName, requesterEmail } =
    body;

  if (!str(title) || title.length < 3)
    push('title', 'Title must be at least 3 characters long.');
  else if (title.length > 120)
    push('title', 'Title must be at most 120 characters long.');

  if (!str(description) || description.length < 10)
    push('description', 'Description must be at least 10 characters long.');
  else if (description.length > 2000)
    push('description', 'Description must be at most 2000 characters long.');

  if (!str(category) || category.length < 2)
    push('category', 'Category must be at least 2 characters long.');
  else if (category.length > 50)
    push('category', 'Category must be at most 50 characters long.');

  if (!str(priority) || !PRIORITY_VALUES.includes(priority))
    push('priority', `Priority must be one of ${PRIORITY_VALUES.join(', ')}.`);

  if (!str(requesterName) || requesterName.length < 2)
    push('requesterName', 'Requester name must be at least 2 characters long.');
  else if (requesterName.length > 100)
    push('requesterName', 'Requester name must be at most 100 characters long.');

  if (!str(requesterEmail) || !EMAIL_RE.test(requesterEmail))
    push('requesterEmail', 'Enter a valid email address.');
  else if (requesterEmail.length > 254)
    push('requesterEmail', 'Email must be at most 254 characters long.');

  return errors;
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

export const handlers = [
  http.get(`${API}/requests`, ({ request }) => {
    const instance = '/api/requests';
    const denied = unauthorized(request, instance);
    if (denied) return denied;

    const parsed = parseListQuery(new URL(request.url));
    if ('badRequest' in parsed) {
      return problem(400, 'Invalid request', parsed.badRequest, instance);
    }
    return HttpResponse.json(applyQuery(allRequests(), parsed));
  }),

  http.post(`${API}/requests`, async ({ request }) => {
    const instance = '/api/requests';
    const denied = unauthorized(request, instance);
    if (denied) return denied;

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return problem(
        400,
        'Invalid request',
        'Request body must be valid JSON.',
        instance,
      );
    }

    const errors = validateCreate(body);
    if (Object.keys(errors).length > 0) {
      return validationProblem(instance, errors);
    }

    const created = insertRequest(body as unknown as CreateServiceRequest);
    return HttpResponse.json(created, {
      status: 201,
      headers: { Location: `${API}/requests/${created.id}` },
    });
  }),

  http.get(`${API}/requests/:requestId`, ({ request, params }) => {
    const id = String(params.requestId);
    const instance = `/api/requests/${id}`;
    const denied = unauthorized(request, instance);
    if (denied) return denied;

    const found = findRequest(id);
    if (!found) {
      return problem(
        404,
        'Service request not found',
        `No service request exists with id ${id}.`,
        instance,
      );
    }
    return HttpResponse.json(found);
  }),

  http.patch(`${API}/requests/:requestId/status`, async ({ request, params }) => {
    const id = String(params.requestId);
    const instance = `/api/requests/${id}/status`;
    const denied = unauthorized(request, instance);
    if (denied) return denied;

    const found = findRequest(id);
    if (!found) {
      return problem(
        404,
        'Service request not found',
        `No service request exists with id ${id}.`,
        instance,
      );
    }

    let body: UpdateServiceRequestStatus;
    try {
      body = (await request.json()) as UpdateServiceRequestStatus;
    } catch {
      return problem(
        400,
        'Invalid request',
        'Request body must be valid JSON.',
        instance,
      );
    }

    if (!STATUS_VALUES.includes(body.status) || typeof body.version !== 'number') {
      return problem(
        400,
        'Invalid request',
        "Body must include a valid 'status' and integer 'version'.",
        instance,
      );
    }
    if (
      body.note !== undefined &&
      (typeof body.note !== 'string' || body.note.length > 500)
    ) {
      return validationProblem(
        instance,
        { note: ['Note must be at most 500 characters long.'] },
        'The submitted status change contains invalid fields.',
      );
    }

    if (body.version !== found.version) {
      return problem(
        409,
        'Update conflict',
        'The request was updated by someone else. Refresh and try again.',
        instance,
      );
    }

    if (!canTransition(found.status, body.status)) {
      return validationProblem(
        instance,
        {
          status: [
            `Transition from ${found.status} to ${body.status} is not allowed.`,
          ],
        },
        found.status === 'CLOSED'
          ? 'A CLOSED request cannot be reopened.'
          : 'The requested status transition is not allowed.',
      );
    }

    const updated: ServiceRequest = {
      ...found,
      status: body.status,
      updatedAt: new Date().toISOString(),
      version: found.version + 1,
    };
    replaceRequest(updated);
    return HttpResponse.json(updated);
  }),
];
