import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { ReportForm } from '../../components/ReportForm'
import { ReportTable } from '../../components/submissions'
import { Button, Modal, PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys } from '../../lib/queries'
import type { Report } from '../../lib/types'

export function StudentReportsPage() {
  const query = useQuery({ queryKey: queryKeys.studentReports, queryFn: api.student.reports })
  const [editing, setEditing] = useState<Report | null | undefined>(undefined)

  return (
    <>
      <PageHeader
        title="Laporan Saya"
        description="Laporan kegiatan MBKM yang sudah kamu kumpulkan."
        action={<Button onClick={() => setEditing(null)}><Plus className="size-4" aria-hidden /> Laporan baru</Button>}
      />
      <ReportTable
        reports={query.data}
        state={query}
        detailBase="/laporan"
        emptyText={{ title: 'Belum ada laporan', description: 'Kumpulkan laporan pertamamu lewat tombol Laporan baru.' }}
        actions={(r) =>
          r.verifikasi === true ? null : (
            <Button variant="ghost" className="px-2 py-1" onClick={() => setEditing(r)}>
              <Pencil className="size-4" aria-hidden /> Ubah
            </Button>
          )
        }
      />
      <Modal open={editing !== undefined} title={editing ? 'Ubah laporan' : 'Kumpulkan laporan'} onClose={() => setEditing(undefined)}>
        {editing !== undefined && <ReportForm key={editing?.laporanId ?? 'new'} initial={editing} onDone={() => setEditing(undefined)} />}
      </Modal>
    </>
  )
}
