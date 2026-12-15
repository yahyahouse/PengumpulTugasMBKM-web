import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { FilterBar } from '../../components/FilterBar'
import { Pagination } from '../../components/Pagination'
import { FinalProjectTable, ReportTable } from '../../components/submissions'
import { PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys } from '../../lib/queries'
import { useSubmissionFilters } from '../../lib/useSubmissionFilters'

function emptyText(kind: string, filtered: boolean) {
  return filtered
    ? { title: `Tidak ada ${kind} yang cocok`, description: 'Ubah atau reset filter.' }
    : { title: `Belum ada ${kind}`, description: `Belum ada mahasiswa yang mengumpulkan ${kind}.` }
}

export function AdminReportsPage() {
  const filters = useSubmissionFilters()
  const query = useQuery({
    queryKey: [...queryKeys.adminReports, filters.query],
    queryFn: () => api.admin.reports(filters.query),
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <PageHeader title="Semua Laporan" description="Seluruh laporan MBKM dari semua mahasiswa." />
      <FilterBar
        values={filters.values}
        onChange={filters.setFilter}
        onReset={filters.reset}
        active={filters.active}
        total={query.data?.totalItems}
        searchPlaceholder="Cari nama, NPM, atau judul"
      />
      <ReportTable reports={query.data?.items} state={query} showStudent detailBase="/admin/laporan" emptyText={emptyText('laporan', filters.active)} />
      <Pagination page={filters.page} totalPages={query.data?.totalPages ?? 0} onChange={filters.setPage} />
    </>
  )
}

export function AdminFinalProjectsPage() {
  const filters = useSubmissionFilters()
  const query = useQuery({
    queryKey: [...queryKeys.adminFinalProjects, filters.query],
    queryFn: () => api.admin.finalProjects(filters.query),
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <PageHeader title="Semua Tugas Akhir" description="Seluruh tugas akhir MBKM dari semua mahasiswa." />
      <FilterBar
        values={filters.values}
        onChange={filters.setFilter}
        onReset={filters.reset}
        active={filters.active}
        total={query.data?.totalItems}
        searchPlaceholder="Cari nama atau NPM"
      />
      <FinalProjectTable projects={query.data?.items} state={query} showStudent detailBase="/admin/tugas-akhir" emptyText={emptyText('tugas akhir', filters.active)} />
      <Pagination page={filters.page} totalPages={query.data?.totalPages ?? 0} onChange={filters.setPage} />
    </>
  )
}
