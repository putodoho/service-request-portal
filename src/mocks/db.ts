import type { CreateServiceRequest, ServiceRequest } from '../types/domain';
import { buildSeed } from './seed';

/**
 * In-memory store backing the MSW handlers. `resetDb()` restores the seed
 * between tests so every test starts from a known state.
 */

let requests: ServiceRequest[] = buildSeed();
let nextIdNumber = 1001 + requests.length;

export function resetDb(): void {
  requests = buildSeed();
  nextIdNumber = 1001 + requests.length;
}

export function allRequests(): ServiceRequest[] {
  return requests;
}

export function findRequest(id: string): ServiceRequest | undefined {
  return requests.find((r) => r.id === id);
}

export function insertRequest(input: CreateServiceRequest): ServiceRequest {
  const now = new Date().toISOString();
  const created: ServiceRequest = {
    id: `REQ-${String(nextIdNumber++).padStart(4, '0')}`,
    ...input,
    status: 'OPEN',
    createdAt: now,
    updatedAt: now,
    version: 1,
  };
  requests = [created, ...requests];
  return created;
}

export function replaceRequest(updated: ServiceRequest): void {
  requests = requests.map((r) => (r.id === updated.id ? updated : r));
}
