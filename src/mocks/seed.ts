import type {
  ServiceRequest,
  ServiceRequestPriority,
  ServiceRequestStatus,
} from '../types/domain';

/**
 * Deterministic seed data for the mock API. 45 requests spread across
 * statuses, priorities, categories and dates so pagination (5 pages at
 * pageSize 10), filtering, searching and sorting are all exercisable.
 */

const TITLES: ReadonlyArray<[title: string, category: string]> = [
  ['Unable to access customer portal', 'Access'],
  ['Duplicate invoice on February statement', 'Billing'],
  ['VPN drops every 30 minutes', 'Network'],
  ['Self-service app is down for all users', 'Outage'],
  ['Password reset email never arrives', 'Access'],
  ['Wrong tax rate applied to invoice', 'Billing'],
  ['Slow file transfers to branch office', 'Network'],
  ['Dashboard charts fail to load', 'Performance'],
  ['Cannot export monthly report to PDF', 'Reports'],
  ['Two-factor prompt loops endlessly', 'Access'],
  ['Refund not reflected on account', 'Billing'],
  ['Printer queue stuck in head office', 'Hardware'],
  ['API returns 500 on bulk upload', 'Integrations'],
  ['Mobile app crashes on launch', 'Bug'],
  ['Statement download link expired', 'Billing'],
];

const REQUESTERS: ReadonlyArray<[name: string, email: string]> = [
  ['Alice Johnson', 'alice.johnson@example.com'],
  ['Bob Smith', 'bob.smith@example.com'],
  ['Charlie Brown', 'charlie.brown@example.com'],
  ['Diana Prince', 'diana.prince@example.com'],
  ['Ethan Hunt', 'ethan.hunt@example.com'],
  ['Fiona Gallagher', 'fiona.gallagher@example.com'],
  ['George Miller', 'george.miller@example.com'],
  ['Hannah Lee', 'hannah.lee@example.com'],
  ['Ian Wright', 'ian.wright@example.com'],
];

const STATUSES: readonly ServiceRequestStatus[] = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

const PRIORITIES: readonly ServiceRequestPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

const SEED_COUNT = 45;

/** Cyclic index access; safe because i is taken modulo the array length. */
function pick<T>(arr: readonly T[], i: number): T {
  return arr[i % arr.length] as T;
}
const BASE_TIME_MS = Date.UTC(2026, 1, 1, 8, 0, 0); // 2026-02-01T08:00:00Z

export function buildSeed(): ServiceRequest[] {
  return Array.from({ length: SEED_COUNT }, (_, i) => {
    const [title, category] = pick(TITLES, i);
    const [requesterName, requesterEmail] = pick(REQUESTERS, i);
    // i % 4 and floor(i / 4) % 4 walk all 16 status x priority combinations.
    const status = pick(STATUSES, i);
    const priority = pick(PRIORITIES, Math.floor(i / STATUSES.length));
    // Spread creation times ~9h apart, newest for the highest id.
    const createdMs = BASE_TIME_MS + i * 9 * 60 * 60 * 1000;
    const version = status === 'OPEN' ? 1 : 1 + ((i * 3) % 5);
    const updatedMs = createdMs + (version - 1) * 4 * 60 * 60 * 1000;

    return {
      id: `REQ-${String(1001 + i).padStart(4, '0')}`,
      title: `${title}${i >= TITLES.length ? ` (${category} follow-up ${Math.floor(i / TITLES.length)})` : ''}`,
      description: `Reported issue: ${title.toLowerCase()}. The problem persists after basic troubleshooting and needs investigation by the support team.`,
      category,
      priority,
      status,
      requesterName,
      requesterEmail,
      createdAt: new Date(createdMs).toISOString(),
      updatedAt: new Date(updatedMs).toISOString(),
      version,
    } satisfies ServiceRequest;
  });
}
