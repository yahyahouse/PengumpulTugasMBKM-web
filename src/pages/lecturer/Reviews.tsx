import { useQuery } from '@tanstack/react-query'
import { FinalProjectTable, ReportTable, ReviewActions } from '../../components/submissions'
import { PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys } from '../../lib/queries'

export function LecturerReportsPage() {
  const query = useQuery({ queryKey: queryKeys.lecturerReports, queryFn: api.lecturer.reports })
  return (
    <>
      <PageHeader title="Laporan Bimbingan" description="Terima atau tolak laporan mahasiswa yang kamu bimbing." />
      <ReportTable
        reports={query.data}
        state={query}
        showStudent
        actions={(r) => (
          <ReviewActions
            verifikasi={r.verifikasi}
            invalidate={queryKeys.lecturerReports}
            approve={() => api.lecturer.approveReport(r.laporanId)}
            reject={(catatan) => api.lecturer.rejectReport(r.laporanId, catatan)}
          />
        )}
      />
    </>
  )
}

export function LecturerFinalProjectsPage() {
  const query = useQuery({ queryKey: queryKeys.lecturerFinalProjects, queryFn: api.lecturer.finalProjects })
  return (
    <>
      <PageHeader title="Tugas Akhir Bimbingan" description="Periksa berkas lalu terima atau tolak tugas akhir." />
      <FinalProjectTable
        projects={query.data}
        state={query}
        showStudent
        actions={(p) => (
          <ReviewActions
            verifikasi={p.verifikasi}
            invalidate={queryKeys.lecturerFinalProjects}
            approve={() => api.lecturer.approveFinalProject(p.tugasAkhirId)}
            reject={(catatan) => api.lecturer.rejectFinalProject(p.tugasAkhirId, catatan)}
          />
        )}
      />
    </>
  )
}
