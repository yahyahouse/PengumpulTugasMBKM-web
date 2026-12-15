import { useSearchParams } from 'react-router'
import type { SubmissionQuery } from './types'

export type FilterKey = 'status' | 'program' | 'dosen' | 'q'

/**
 * Admin list filters and page, kept in the URL (?status=&program=&dosen=&q=&page=) so a filtered view
 * survives a refresh and can be shared. The URL page is 1-based; the API's is 0-based.
 */
export function useSubmissionFilters() {
  const [params, setParams] = useSearchParams()
  const values: Record<FilterKey, string> = {
    status: params.get('status') ?? '',
    program: params.get('program') ?? '',
    dosen: params.get('dosen') ?? '',
    q: params.get('q') ?? '',
  }
  const page = Math.max(1, Number(params.get('page')) || 1)

  const query: SubmissionQuery = {
    page: page - 1,
    status: values.status || undefined,
    program: values.program || undefined,
    dosen: values.dosen || undefined,
    q: values.q || undefined,
  }

  function update(mutate: (next: URLSearchParams) => void) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        mutate(next)
        return next
      },
      { replace: true },
    )
  }

  return {
    values,
    page,
    query,
    active: Object.values(values).some(Boolean),
    /** Changing a filter starts again at page 1. */
    setFilter: (key: FilterKey, value: string) =>
      update((next) => {
        if (value) next.set(key, value)
        else next.delete(key)
        next.delete('page')
      }),
    setPage: (n: number) => update((next) => (n > 1 ? next.set('page', String(n)) : next.delete('page'))),
    reset: () => setParams({}, { replace: true }),
  }
}
