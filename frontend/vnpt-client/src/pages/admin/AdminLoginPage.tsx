
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import './Admin.css'

function getHomePath(
  roleCode?: string,
  mustChangePassword?: boolean,
) {
  if (mustChangePassword) {
    return '/doi-mat-khau'
  }

  return roleCode === 'ADMIN' ? '/quan-tri' : '/nhan-vien'
}

function AdminLoginPage() {
  const { login, staff } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (staff) {
  return (
    <Navigate
      to={getHomePath(staff.roleCode, staff.mustChangePassword)}
      replace
    />
  )
}

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(username.trim(), password)

      // Đọc tài khoản vừa đăng nhập từ session sau khi xác thực.
      const saved = sessionStorage.getItem('vnpt_admin_session')
      const session = saved ? JSON.parse(saved) : null

      navigate(
  getHomePath(
    session?.staff?.roleCode,
    session?.staff?.mustChangePassword,
  ),
  { replace: true },
)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Đăng nhập thất bại.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-decoration admin-login-decoration-one" />
      <div className="admin-login-decoration admin-login-decoration-two" />

      <section className="admin-login-card">
        <Link to="/" className="admin-login-brand">
        <img
  src="/vnpt-logo.png"
  alt="VNPT"
  className="admin-brand-image"
/>
        
        </Link>

        <div className="admin-login-heading">
          <h1>Đăng nhập CBNV</h1>
          <p>Dành cho cán bộ, nhân viên và kỹ thuật viên VNPT.</p>
        </div>

        {error && (
          <div className="admin-login-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="admin-username">Tên đăng nhập</label>
          <input
            id="admin-username"
            type="text"
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />

          <label htmlFor="admin-password">Mật khẩu</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button
            className="admin-login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Đang xác thực...' : 'Đăng nhập'}
          </button>
        </form>

        <Link to="/" className="admin-login-back">
          ← Quay lại website VNPT
        </Link>
      </section>

      <p className="admin-login-footer">
        VNPT Website · Hệ thống nội bộ
      </p>
    </main>
  )
}

export default AdminLoginPage
