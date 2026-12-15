import { FinalProjectTable, ReportTable, ReviewActions } from '../../components/submissions'
import { PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys, useLecturerFinalProjects, useLecturerReports } from '../../lib/queries'

export function LecturerReportsPage() {
  const query = useLecturerReports()
  return (
    <>
      <PageHeader title="Laporan Bimbingan" description="Terima atau tolak laporan mahasiswa yang kamu bimbing." />
      <ReportTable
        reports={query.data}
        state={query}
        detailBase="/dosen/laporan"
        showStudent
        emptyText={{ title: 'Belum ada laporan bimbingan', description: 'Laporan dari mahasiswa yang memilihmu sebagai pembimbing akan muncul di sini.' }}
        actions={(r) => (
          <ReviewActions
            verifikasi={r.verifikasi}
            invalidate={[queryKeys.lecturerReports, queryKeys.history]}
            approve={() => api.lecturer.approveReport(r.laporanId)}
            reject={(catatan) => api.lecturer.rejectReport(r.laporanId, catatan)}
          />
        )}
      />
    </>
  )
}

export function LecturerFinalProjectsPage() {
  const query = useLecturerFinalProjects()
  return (
    <>
      <PageHeader title="Tugas Akhir Bimbingan" description="Periksa berkas lalu terima atau tolak tugas akhir." />
      <FinalProjectTable
        projects={query.data}
        state={query}
        detailBase="/dosen/tugas-akhir"
        showStudent
        emptyText={{ title: 'Belum ada tugas akhir bimbingan', description: 'Tugas akhir dari mahasiswa yang memilihmu sebagai pembimbing akan muncul di sini.' }}
        actions={(p) => (
          <ReviewActions
            verifikasi={p.verifikasi}
            invalidate={[queryKeys.lecturerFinalProjects, queryKeys.history]}
            approve={() => api.lecturer.approveFinalProject(p.tugasAkhirId)}
            reject={(catatan) => api.lecturer.rejectFinalProject(p.tugasAkhirId, catatan)}
          />
        )}
      />
    </>
  )
}
