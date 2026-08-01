import { useRequestsQuery } from '../hooks/useRequestsQuery';
import { useListParams } from '../hooks/useListParams';
import { FiltersToolbar } from '../components/FiltersToolbar';
import { RequestsTable } from '../components/RequestsTable';
import { RequestCards } from '../components/RequestCards';
import { Pagination } from '../components/Pagination';
import { SkeletonRows } from '../../../shared/components/Skeleton';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';

export function RequestsListPage() {
  const { params, query, update, clearFilters, activeFilterCount } = useListParams();
  const { data, isPending, isError, error, refetch, isPlaceholderData } =
    useRequestsQuery(query);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="sr-only">Service requests</h1>
      <FiltersToolbar
        params={params}
        activeFilterCount={activeFilterCount}
        onChange={update}
      />

      {isPending ? (
        <SkeletonRows />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.total === 0 ? (
        <EmptyState
          onClearFilters={activeFilterCount > 0 ? clearFilters : undefined}
        />
      ) : (
        <div
          aria-busy={isPlaceholderData}
          className={isPlaceholderData ? 'opacity-60 transition-opacity' : ''}
        >
          <RequestsTable items={data.items} />
          <RequestCards items={data.items} />
        </div>
      )}

      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          totalPages={data.totalPages}
          onPageChange={(page) => update({ page })}
        />
      )}
    </section>
  );
}
