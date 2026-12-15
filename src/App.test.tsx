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
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({ token: 't', type: 'Bearer', userId: 'u1', username: 'user', email: 'u@x.com', roles }),
  )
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
        : envelope(200, []),
    )
    renderAt('/login')

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))

    expect(await screen.findByRole('heading', { name: 'Semua Laporan' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!).token).toBe('jwt')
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
    expect(screen.getByLabelText('NPM')).toHaveAttribute('minlength', '10')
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
