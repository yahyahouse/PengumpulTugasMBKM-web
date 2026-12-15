import { Route, Routes } from 'react-router'
import { NotFoundPage } from './pages/NotFound'
import { GuestOnly, HomeRedirect, RequireAuth } from './components/guards'
import { Layout } from './components/Layout'
import { AdminLecturersPage, AdminUsersPage } from './pages/admin/People'
import { AdminFinalProjectsPage, AdminReportsPage } from './pages/admin/Submissions'
import { ForgotPasswordPage } from './pages/auth/ForgotPassword'
import { LoginPage } from './pages/auth/Login'
import { RegisterPage } from './pages/auth/Register'
import { ResetPasswordPage } from './pages/auth/ResetPassword'
import { LecturerFinalProjectsPage, LecturerReportsPage } from './pages/lecturer/Reviews'
import { ProfilePage } from './pages/Profile'
import { StudentFinalProjectsPage } from './pages/student/FinalProjects'
import { StudentReportsPage } from './pages/student/Reports'

export function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/lupa-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/profil" element={<ProfilePage />} />
          <Route element={<RequireAuth roles={['MAHASISWA']} />}>
            <Route path="/laporan" element={<StudentReportsPage />} />
            <Route path="/tugas-akhir" element={<StudentFinalProjectsPage />} />
          </Route>
          <Route element={<RequireAuth roles={['DOSEN']} />}>
            <Route path="/dosen/laporan" element={<LecturerReportsPage />} />
            <Route path="/dosen/tugas-akhir" element={<LecturerFinalProjectsPage />} />
          </Route>
          <Route element={<RequireAuth roles={['ADMIN']} />}>
            <Route path="/admin/laporan" element={<AdminReportsPage />} />
            <Route path="/admin/tugas-akhir" element={<AdminFinalProjectsPage />} />
            <Route path="/admin/pengguna" element={<AdminUsersPage />} />
            <Route path="/admin/dosen" element={<AdminLecturersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      <Route path="/" element={<HomeRedirect />} />
    </Routes>
  )
}
