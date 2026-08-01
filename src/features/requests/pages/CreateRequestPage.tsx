import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '../../../shared/api/client';
import { useCreateRequestMutation } from '../hooks/useCreateRequestMutation';

/**
 * Client-side schema mirroring the constraints in api/openapi.yaml.
 * The server (mocked per the same contract) remains the authority:
 * a 422 response is mapped back onto the fields below.
 */
const createRequestSchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters long.')
    .max(120, 'Title must be at most 120 characters long.'),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters long.')
    .max(2000, 'Description must be at most 2000 characters long.'),
  category: z
    .string()
    .min(2, 'Category must be at least 2 characters long.')
    .max(50, 'Category must be at most 50 characters long.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  requesterName: z
    .string()
    .min(2, 'Requester name must be at least 2 characters long.')
    .max(100, 'Requester name must be at most 100 characters long.'),
  requesterEmail: z
    .string()
    .email('Enter a valid email address.')
    .max(254, 'Email must be at most 254 characters long.'),
});

type CreateRequestForm = z.infer<typeof createRequestSchema>;

const CATEGORY_SUGGESTIONS = ['Access', 'Billing', 'Network', 'Outage'];

const FIELD_NAMES: readonly (keyof CreateRequestForm)[] = [
  'title',
  'description',
  'category',
  'priority',
  'requesterName',
  'requesterEmail',
];

export function CreateRequestPage() {
  const navigate = useNavigate();
  const mutation = useCreateRequestMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateRequestForm>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: { priority: 'MEDIUM' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const created = await mutation.mutateAsync(values);
      void navigate(`/requests/${created.id}`);
    } catch (err) {
      // Map server-side 422 field errors back onto the form.
      if (err instanceof ApiError && err.fieldErrors) {
        for (const [field, messages] of Object.entries(err.fieldErrors)) {
          if ((FIELD_NAMES as readonly string[]).includes(field) && messages[0]) {
            setError(field as keyof CreateRequestForm, {
              type: 'server',
              message: messages[0],
            });
          }
        }
      }
      // Other errors (401/500) render below via mutation.error.
    }
  });

  const generalError =
    mutation.error instanceof ApiError &&
    mutation.error.status !== 422 &&
    mutation.error.problem;

  const inputClass = (hasError: boolean) =>
    `rounded-md border px-3 py-2 text-sm ${
      hasError ? 'border-red-400' : 'border-slate-300'
    }`;

  return (
    <section className="mx-auto max-w-2xl">
      <Link to="/requests" className="text-sm text-brand-700 hover:underline">
        ← Back to requests
      </Link>
      <div className="mt-3 rounded-lg border border-slate-200 bg-white p-5">
        <h1 className="text-lg font-semibold text-slate-900">Create new request</h1>

        <form
          onSubmit={(e) => void onSubmit(e)}
          noValidate
          className="mt-4 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="title" className="text-sm font-medium text-slate-700">
              Title{' '}
              <span aria-hidden="true" className="text-red-600">
                *
              </span>
            </label>
            <input
              id="title"
              type="text"
              aria-invalid={!!errors.title}
              {...register('title')}
              className={inputClass(!!errors.title)}
            />
            {errors.title && (
              <p role="alert" className="text-xs text-red-700">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="description"
              className="text-sm font-medium text-slate-700"
            >
              Description{' '}
              <span aria-hidden="true" className="text-red-600">
                *
              </span>
            </label>
            <textarea
              id="description"
              rows={4}
              aria-invalid={!!errors.description}
              {...register('description')}
              className={inputClass(!!errors.description)}
            />
            {errors.description && (
              <p role="alert" className="text-xs text-red-700">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="category"
                className="text-sm font-medium text-slate-700"
              >
                Category{' '}
                <span aria-hidden="true" className="text-red-600">
                  *
                </span>
              </label>
              {/* Free text per the contract; datalist offers common suggestions. */}
              <input
                id="category"
                type="text"
                list="category-suggestions"
                aria-invalid={!!errors.category}
                {...register('category')}
                className={inputClass(!!errors.category)}
              />
              <datalist id="category-suggestions">
                {CATEGORY_SUGGESTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {errors.category && (
                <p role="alert" className="text-xs text-red-700">
                  {errors.category.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="priority"
                className="text-sm font-medium text-slate-700"
              >
                Priority{' '}
                <span aria-hidden="true" className="text-red-600">
                  *
                </span>
              </label>
              <select
                id="priority"
                {...register('priority')}
                className={inputClass(!!errors.priority)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
              {errors.priority && (
                <p role="alert" className="text-xs text-red-700">
                  {errors.priority.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="requesterName"
                className="text-sm font-medium text-slate-700"
              >
                Requester name{' '}
                <span aria-hidden="true" className="text-red-600">
                  *
                </span>
              </label>
              <input
                id="requesterName"
                type="text"
                aria-invalid={!!errors.requesterName}
                {...register('requesterName')}
                className={inputClass(!!errors.requesterName)}
              />
              {errors.requesterName && (
                <p role="alert" className="text-xs text-red-700">
                  {errors.requesterName.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="requesterEmail"
                className="text-sm font-medium text-slate-700"
              >
                Requester email{' '}
                <span aria-hidden="true" className="text-red-600">
                  *
                </span>
              </label>
              <input
                id="requesterEmail"
                type="email"
                aria-invalid={!!errors.requesterEmail}
                {...register('requesterEmail')}
                className={inputClass(!!errors.requesterEmail)}
              />
              {errors.requesterEmail && (
                <p role="alert" className="text-xs text-red-700">
                  {errors.requesterEmail.message}
                </p>
              )}
            </div>
          </div>

          {generalError && (
            <p role="alert" className="text-sm text-red-700">
              {generalError.detail ?? generalError.title}
              {generalError.traceId && (
                <span className="mt-0.5 block font-mono text-xs text-slate-400">
                  Trace ID: {generalError.traceId}
                </span>
              )}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Link
              to="/requests"
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting…' : 'Submit request'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
