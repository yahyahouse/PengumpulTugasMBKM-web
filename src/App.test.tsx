import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from './App'
import { SESSION_STORAGE_KEY } from './lib/api'
import { AuthProvider } from './lib/auth'
import type { Role } from './lib/types'
import { envelope, mockFetch } from './test/helpers'

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function signIn(roles: Role[]) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ userId: 'u1', username: 'user', email: 'u@x.com', roles }))
}

function page<T>(items: T[]) {
  return { items, page: 0, size: 20, totalItems: items.length, totalPages: items.length ? 1 : 0 }
}

describe('routing', () => {
  it('sends anonymous users to login', async () => {
    renderAt('/laporan')
    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()
  })

  it('keeps students out of admin pages', async () => {
    signIn(['MAHASISWA'])
    mockFetch(() => envelope(200, []))
    renderAt('/admin/pengguna')
    expect(await screen.findByRole('heading', { name: 'Laporan Saya' })).toBeInTheDocument()
  })

  it('shows lecturers their review queue with approve/reject actions', async () => {
    signIn(['DOSEN'])
    mockFetch(() =>
      envelope(200, [{ laporanId: 1, userId: 's1', dosenId: 'd1', namaMahasiswa: 'Budi Santoso', namaDosen: 'Bu Dosen', programId: 1, laporan: 'Minggu 1', verifikasi: null, catatan: null, waktuPengumpulan: null, waktuUpdate: null }]),
    )
    renderAt('/dosen/laporan')
    expect(await screen.findByText('Minggu 1')).toBeInTheDocument()
    expect(screen.getByText('Menunggu')).toBeInTheDocument()
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument()
    expect(screen.getByText('Bu Dosen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Terima/ })).toBeEnabled()
  })

  it('hides review actions once a report has been decided', async () => {
    signIn(['DOSEN'])
    const report = { userId: 's1', dosenId: 'd1', namaMahasiswa: 'Budi', namaDosen: 'Bu Dosen', programId: 1, waktuPengumpulan: null, waktuUpdate: null }
    mockFetch(() =>
      envelope(200, [
        { ...report, laporanId: 1, laporan: 'Ditolak dulu', verifikasi: false, catatan: 'kurang' },
        { ...report, laporanId: 2, laporan: 'Sudah oke', verifikasi: true, catatan: null },
      ]),
    )
    renderAt('/dosen/laporan')

    expect(await screen.findByText('Menunggu revisi mahasiswa')).toBeInTheDocument()
    expect(screen.getByText('Selesai')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Terima/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tolak/ })).not.toBeInTheDocument()
  })
})

describe('login', () => {
  it('stores the session and lands admins on their dashboard', async () => {
    mockFetch((url) =>
      url.endsWith('/auth/login')
        ? envelope(200, { token: 'jwt', type: 'Bearer', userId: 'a1', username: 'admin', email: 'a@x.com', roles: ['ADMIN'] })
        : url.includes('/admin/') ? envelope(200, page([])) : envelope(200, []),
    )
    renderAt('/login')

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByRole('heading', { name: 'Semua Laporan' })).toBeInTheDocument()
    const stored = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!)
    expect(stored).toEqual({ userId: 'a1', username: 'admin', email: 'a@x.com', roles: ['ADMIN'] })
    expect(JSON.stringify(localStorage)).not.toContain('jwt')
  })

  it('shows the backend error message', async () => {
    mockFetch(() => envelope(401, null, 'Invalid password'))
    renderAt('/login')

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid password')
  })
})

describe('register', () => {
  it('applies the backend field limits and explains the username rule', () => {
    renderAt('/register')

    const username = screen.getByLabelText('Username')
    expect(username).toHaveAttribute('minlength', '10')
    expect(username).toHaveAttribute('maxlength', '20')
    expect(screen.getByText('10–20 karakter. Bukan email.')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('maxlength', '40')
    expect(screen.getByLabelText('NPM')).toHaveAttribute('pattern', '\\d{10,20}')
  })
})

describe('admin users', () => {
  const role = (name: Role) => ({ roleId: 1, name })
  const users = [
    { userId: 'a', username: 'adminuser01', namaLengkap: 'Ana Admin', email: 'a@x.com', npm: null, noHp: null, prodi: [], role: [role('MAHASISWA'), role('ADMIN')] },
    { userId: 'd', username: 'dosenuser01', namaLengkap: 'Dedi Dosen', email: 'd@x.com', npm: null, noHp: null, prodi: [], role: [role('MAHASISWA'), role('DOSEN')] },
    { userId: 's', username: 'siswauser01', namaLengkap: 'Sari Siswa', email: 's@x.com', npm: null, noHp: null, prodi: [], role: [role('MAHASISWA')] },
  ]

  it('filters the user list by role and keeps the choice in the URL', async () => {
    signIn(['ADMIN'])
    mockFetch((url) => (url.endsWith('/admin/users') ? envelope(200, users) : envelope(200, [])))
    renderAt('/admin/pengguna')

    expect(await screen.findByText('Sari Siswa')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Semua/ })).toHaveTextContent('3')
    expect(screen.getByRole('tab', { name: /Dosen/ })).toHaveTextContent('1')

    await userEvent.click(screen.getByRole('tab', { name: /Dosen/ }))

    expect(screen.getByRole('tab', { name: /Dosen/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Dedi Dosen')).toBeInTheDocument()
    expect(screen.queryByText('Sari Siswa')).not.toBeInTheDocument()
    expect(screen.queryByText('Ana Admin')).not.toBeInTheDocument()
  })

  it('opens with the role from the URL', async () => {
    signIn(['ADMIN'])
    mockFetch((url) => (url.endsWith('/admin/users') ? envelope(200, users) : envelope(200, [])))
    renderAt('/admin/pengguna?role=ADMIN')

    expect(await screen.findByText('Ana Admin')).toBeInTheDocument()
    expect(screen.queryByText('Dedi Dosen')).not.toBeInTheDocument()
  })
})

describe('review feedback', () => {
  const base = { userId: 's1', namaMahasiswa: 'Budi', npmMahasiswa: '1910631170146', namaDosen: 'Bu Dosen', programId: 1, catatan: null, waktuPengumpulan: null }

  it('shows a 404 page for unknown addresses instead of redirecting', async () => {
    signIn(['MAHASISWA'])
    mockFetch(() => envelope(200, []))
    renderAt('/tidak-ada')
    expect(await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeInTheDocument()
  })

  it('sends anonymous visitors of unknown addresses to login', async () => {
    renderAt('/tidak-ada')
    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()
  })

  it('puts pending reviews first and counts them in the sidebar', async () => {
    signIn(['DOSEN'])
    mockFetch((url) =>
      url.includes('/lecturer/reports')
        ? envelope(200, [
            { ...base, laporanId: 1, dosenId: 'd1', laporan: 'Sudah diterima', verifikasi: true, waktuUpdate: 3 },
            { ...base, laporanId: 2, dosenId: 'd1', laporan: 'Masih menunggu', verifikasi: null, waktuUpdate: 1 },
          ])
        : envelope(200, []),
    )
    renderAt('/dosen/laporan')

    const rows = await screen.findAllByRole('row')
    expect(rows[1]).toHaveTextContent('Masih menunggu')
    expect(rows[2]).toHaveTextContent('Sudah diterima')
    expect(screen.getAllByLabelText('1 menunggu review').length).toBeGreaterThan(0)
    expect(screen.getAllByText('1910631170146').length).toBeGreaterThan(0)
  })

  it('asks the server for filtered, paged reports', async () => {
    signIn(['ADMIN'])
    const fetchSpy = mockFetch((url) => {
      if (!url.includes('/admin/reports')) return envelope(200, [])
      const rejected = url.includes('status=rejected')
      return envelope(200, {
        items: [{ ...base, laporanId: rejected ? 2 : 1, dosenId: 'd1', judul: rejected ? 'Laporan revisi' : 'Laporan menunggu', periode: 'Minggu 1', laporan: 'x', verifikasi: rejected ? false : null, waktuUpdate: null }],
        page: url.includes('page=1') ? 1 : 0,
        size: 20,
        totalItems: 25,
        totalPages: 2,
      })
    })
    renderAt('/admin/laporan')

    expect(await screen.findByText('Laporan menunggu')).toBeInTheDocument()
    expect(screen.getByText('Halaman 1 dari 2')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'rejected')
    expect(await screen.findByText('Laporan revisi')).toBeInTheDocument()
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('status=rejected') && String(url).includes('page=0'))).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: /Berikutnya/ }))
    await screen.findByText('Halaman 2 dari 2')
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('status=rejected') && String(url).includes('page=1'))).toBe(true)
  })

  it('does not offer deleting a lecturer who still supervises submissions', async () => {
    signIn(['ADMIN'])
    const lecturer = (dosenId: string, namaLengkap: string, jumlahBimbingan: number) => ({ dosenId, userId: `u-${dosenId}`, namaLengkap, email: `${dosenId}@x.com`, role: [], prodi: [], noHp: null, jumlahBimbingan })
    mockFetch((url) => (url.endsWith('/lecturers') ? envelope(200, [lecturer('d1', 'Dosen Sibuk', 3), lecturer('d2', 'Dosen Kosong', 0)]) : envelope(200, [])))
    renderAt('/admin/dosen')

    expect(await screen.findByText('Membimbing 3 kiriman, tidak bisa dihapus')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Hapus/ })).toHaveLength(1)
  })

  it('never offers the signed-in user as their own supervisor', async () => {
    signIn(['MAHASISWA', 'DOSEN'])
    mockFetch((url) =>
      url.endsWith('/lecturers')
        ? envelope(200, [
            { dosenId: 'd-self', userId: 'u1', namaLengkap: 'Saya Sendiri', email: 'me@x.com', role: [], prodi: [], noHp: null },
            { dosenId: 'd-other', userId: 'u2', namaLengkap: 'Dosen Lain', email: 'o@x.com', role: [], prodi: [], noHp: null },
          ])
        : envelope(200, []),
    )
    const { LecturerSelect } = await import('./components/SubmissionFields')
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AuthProvider>
            <LecturerSelect value="" onChange={() => {}} />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByRole('option', { name: 'Dosen Lain' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Saya Sendiri' })).not.toBeInTheDocument()
  })
})

describe('submission details', () => {
  const report = {
    laporanId: 5, userId: 's1', dosenId: 'd1', namaMahasiswa: 'Budi', npmMahasiswa: '1910631170146', namaDosen: 'Bu Dosen',
    programId: 1, judul: 'Minggu 3: API', periode: 'Minggu ke-3', laporan: 'Selesai login. Repo: https://github.com/x/y ok',
    verifikasi: false, catatan: 'Tambahkan dokumentasi', waktuPengumpulan: 1000, waktuUpdate: 2000,
  }

  it('shows title, period, clickable links, the note and the review history', async () => {
    signIn(['MAHASISWA'])
    mockFetch((url) =>
      url.endsWith('/history/reports/5')
        ? envelope(200, [
            { aksi: 'DIKIRIM', catatan: null, olehNama: 'Budi', waktu: 1000 },
            { aksi: 'PERLU_REVISI', catatan: 'Tambahkan dokumentasi', olehNama: 'Bu Dosen', waktu: 2000 },
          ])
        : envelope(200, report),
    )
    renderAt('/laporan/5')

    expect(await screen.findByRole('heading', { name: 'Minggu 3: API' })).toBeInTheDocument()
    expect(screen.getAllByText('Minggu ke-3').length).toBeGreaterThan(0)
    const link = screen.getByRole('link', { name: 'https://github.com/x/y' })
    expect(link).toHaveAttribute('href', 'https://github.com/x/y')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByText('Catatan dosen: Tambahkan dokumentasi')).toBeInTheDocument()
    expect(await screen.findByText('Perlu revisi', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText(/oleh Bu Dosen/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ubah/ })).toBeInTheDocument()
  })

  it('offers review actions to the lecturer only while pending', async () => {
    signIn(['DOSEN'])
    mockFetch((url) =>
      url.endsWith('/lecturer/reports/5') ? envelope(200, { ...report, verifikasi: null, catatan: null }) : envelope(200, []),
    )
    renderAt('/dosen/laporan/5')

    expect(await screen.findByRole('button', { name: /Terima/ })).toBeInTheDocument()
    expect(await screen.findByText('Dikirim')).toBeInTheDocument()
  })

  it('shows a 404 page for a report that does not exist', async () => {
    signIn(['MAHASISWA'])
    mockFetch(() => envelope(404, null, 'Not Found'))
    renderAt('/laporan/999')

    expect(await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeInTheDocument()
  })

  it('links table rows to the detail page by title', async () => {
    signIn(['MAHASISWA'])
    mockFetch((url) => (url.endsWith('/reports/me') ? envelope(200, [report]) : envelope(200, [])))
    renderAt('/laporan')

    expect(await screen.findByRole('link', { name: 'Minggu 3: API' })).toHaveAttribute('href', '/laporan/5')
  })
})

describe('session', () => {
  it('logs out on the server and forgets the profile', async () => {
    signIn(['MAHASISWA'])
    const fetchSpy = mockFetch(() => envelope(200, []))
    renderAt('/laporan')

    await userEvent.click((await screen.findAllByRole('button', { name: 'Keluar' }))[0])

    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument()
    expect(fetchSpy.mock.calls.some(([url, init]) => String(url).endsWith('/auth/logout') && init?.method === 'POST')).toBe(true)
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('removes a token left in storage by older versions', () => {
    localStorage.setItem('mbkm.session', JSON.stringify({ token: 'old-jwt' }))
    renderAt('/login')

    expect(localStorage.getItem('mbkm.session')).toBeNull()
  })
})
