/**
 * Domain aliases derived from the generated OpenAPI types (src/types/api.ts).
 * The generated file is the single source of truth for the API contract;
 * this module gives the rest of the app short, stable names to import.
 */
import type { components, operations } from './api';

export type ServiceRequest = components['schemas']['ServiceRequest'];
export type ServiceRequestPage = components['schemas']['ServiceRequestPage'];
export type CreateServiceRequest = components['schemas']['CreateServiceRequest'];
export type UpdateServiceRequestStatus =
  components['schemas']['UpdateServiceRequestStatus'];
export type ServiceRequestStatus = components['schemas']['ServiceRequestStatus'];
export type ServiceRequestPriority = components['schemas']['ServiceRequestPriority'];
export type ProblemDetails = components['schemas']['ProblemDetails'];
export type ValidationProblemDetails =
  components['schemas']['ValidationProblemDetails'];

export type ListRequestsQuery = NonNullable<
  operations['listServiceRequests']['parameters']['query']
>;
export type SortOption = NonNullable<ListRequestsQuery['sort']>;
