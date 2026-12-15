import { useSearchParams } from 'react-router'
import { FilterBar } from '../components/FilterBar'
import { verificationOf } from './format'

interface Filterable {
  verifikasi: boolean | null
  programId: number
  dosenId: string
  namaMahasiswa: string | null
  npmMahasiswa: string | null
}


/**
 * Status / program / lecturer / student-search filters for submission lists.
 * The values live in the URL (?status=&program=&dosen=&q=) so a filtered view survives a refresh.
 */
export function useSubmissionFilters<T extends Filterable>(items: T[] | undefined) {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const program = params.get('program') ?? ''
  const dosen = params.get('dosen') ?? ''
  const q = params.get('q') ?? ''

  function set(key: string, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  const needle = q.trim().toLowerCase()
  const filtered = items?.filter(
    (item) =>
      (!status || verificationOf(item.verifikasi) === status) &&
      (!program || item.programId === Number(program)) &&
      (!dosen || item.dosenId === dosen) &&
      (!needle ||
        (item.namaMahasiswa ?? '').toLowerCase().includes(needle) ||
        (item.npmMahasiswa ?? '').includes(needle)),
  )

  const active = Boolean(status || program || dosen || q)

  const bar = (
    <FilterBar
      values={{ status, program, dosen, q }}
      onChange={set}
      onReset={() => setParams({}, { replace: true })}
      active={active}
      shown={filtered?.length ?? 0}
      total={items?.length ?? 0}
    />
  )

  return { filtered, bar }
}
