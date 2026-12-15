import { useQuery } from '@tanstack/react-query'
import { FinalProjectTable, ReportTable } from '../../components/submissions'
import { PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys } from '../../lib/queries'

export function AdminReportsPage() {
  const query = useQuery({ queryKey: queryKeys.adminReports, queryFn: api.admin.reports })
  return (
    <>
      <PageHeader title="Semua Laporan" description="Seluruh laporan MBKM dari semua mahasiswa." />
      <ReportTable reports={query.data} state={query} showStudent />
    </>
  )
}

export function AdminFinalProjectsPage() {
  const query = useQuery({ queryKey: queryKeys.adminFinalProjects, queryFn: api.admin.finalProjects })
  return (
    <>
      <PageHeader title="Semua Tugas Akhir" description="Seluruh tugas akhir MBKM dari semua mahasiswa." />
      <FinalProjectTable projects={query.data} state={query} showStudent />
    </>
  )
}
