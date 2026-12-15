import { useQuery } from '@tanstack/react-query'
import { FinalProjectTable, ReportTable } from '../../components/submissions'
import { useSubmissionFilters } from '../../lib/useSubmissionFilters'
import { PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys } from '../../lib/queries'

export function AdminReportsPage() {
  const query = useQuery({ queryKey: queryKeys.adminReports, queryFn: api.admin.reports })
  const { filtered, bar } = useSubmissionFilters(query.data)
  return (
    <>
      <PageHeader title="Semua Laporan" description="Seluruh laporan MBKM dari semua mahasiswa." />
      {query.data && query.data.length > 0 && bar}
      <ReportTable
        reports={filtered}
        state={query}
        showStudent
        emptyText={
          query.data?.length
            ? { title: 'Tidak ada laporan yang cocok', description: 'Ubah atau reset filter.' }
            : { title: 'Belum ada laporan', description: 'Belum ada mahasiswa yang mengumpulkan laporan.' }
        }
      />
    </>
  )
}

export function AdminFinalProjectsPage() {
  const query = useQuery({ queryKey: queryKeys.adminFinalProjects, queryFn: api.admin.finalProjects })
  const { filtered, bar } = useSubmissionFilters(query.data)
  return (
    <>
      <PageHeader title="Semua Tugas Akhir" description="Seluruh tugas akhir MBKM dari semua mahasiswa." />
      {query.data && query.data.length > 0 && bar}
      <FinalProjectTable
        projects={filtered}
        state={query}
        showStudent
        emptyText={
          query.data?.length
            ? { title: 'Tidak ada tugas akhir yang cocok', description: 'Ubah atau reset filter.' }
            : { title: 'Belum ada tugas akhir', description: 'Belum ada mahasiswa yang mengumpulkan tugas akhir.' }
        }
      />
    </>
  )
}
