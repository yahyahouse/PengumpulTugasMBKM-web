import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { FinalProjectForm } from '../../components/FinalProjectForm'
import { FinalProjectTable } from '../../components/submissions'
import { Button, Modal, PageHeader } from '../../components/ui'
import { api } from '../../lib/endpoints'
import { queryKeys } from '../../lib/queries'
import type { FinalProject } from '../../lib/types'

export function StudentFinalProjectsPage() {
  const query = useQuery({ queryKey: queryKeys.studentFinalProjects, queryFn: api.student.finalProjects })
  const [editing, setEditing] = useState<FinalProject | null | undefined>(undefined)

  return (
    <>
      <PageHeader
        title="Tugas Akhir Saya"
        description="Berkas tugas akhir MBKM dan status verifikasinya."
        action={<Button onClick={() => setEditing(null)}><Plus className="size-4" aria-hidden /> Kumpulkan tugas akhir</Button>}
      />
      <FinalProjectTable
        projects={query.data}
        state={query}
        detailBase="/tugas-akhir"
        emptyText={{ title: 'Belum ada tugas akhir', description: 'Kumpulkan berkas tugas akhirmu lewat tombol Kumpulkan tugas akhir.' }}
        actions={(p) =>
          p.verifikasi === true ? null : (
            <Button variant="ghost" className="px-2 py-1" onClick={() => setEditing(p)}>
              <Pencil className="size-4" aria-hidden /> Ubah
            </Button>
          )
        }
      />
      <Modal open={editing !== undefined} title={editing ? 'Ubah tugas akhir' : 'Kumpulkan tugas akhir'} onClose={() => setEditing(undefined)}>
        {editing !== undefined && (
          <FinalProjectForm key={editing?.tugasAkhirId ?? 'new'} initial={editing} onDone={() => setEditing(undefined)} />
        )}
      </Modal>
    </>
  )
}
