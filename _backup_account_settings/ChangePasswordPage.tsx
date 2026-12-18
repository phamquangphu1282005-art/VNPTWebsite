
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './ChangePasswordPage.css'

function ChangePasswordPage() {
  const { staff, changePassword, logout } = useAuth()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (newPassword.length < 12) {
      setError('Mật khẩu mới phải có ít nhất 12 ký tự.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    if (newPassword === currentPassword) {
      setError('Mật khẩu mới phải khác mật khẩu hiện tại.')
      return
    }

    setLoading(true)

    try {
      await changePassword(
        currentPassword,
        newPassword,
        confirmPassword,
      )

      navigate(
        staff?.roleCode === 'ADMIN' ? '/quan-tri' : '/nhan-vien',
        { replace: true },
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể đổi mật khẩu.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="change-password-page">
      <section className="change-password-card">
        <div className="change-password-brand">
          <span>VN</span>
          <div>
            <strong>VNPT</strong>
            <small>HỆ THỐNG NỘI BỘ</small>
          </div>
        </div>

        <div className="change-password-heading">
          <div className="change-password-icon">🔐</div>
          <h1>Đổi mật khẩu lần đầu</h1>
          <p>
            Xin chào <strong>{staff?.fullName}</strong>.
            Để bảo vệ tài khoản, bạn cần đổi mật khẩu tạm trước khi tiếp tục.
          </p>
        </div>

        <div className="change-password-notice">
          <strong>Yêu cầu mật khẩu</strong>
          <ul>
            <li>Tối thiểu 12 ký tự.</li>
            <li>Không sử dụng lại mật khẩu tạm hiện tại.</li>
            <li>Không chia sẻ mật khẩu với người khác.</li>
          </ul>
        </div>

        {error && (
          <div className="change-password-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="current-password">
            Mật khẩu hiện tại
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />

          <label htmlFor="new-password">
            Mật khẩu mới
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={100}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />

          <label htmlFor="confirm-password">
            Nhập lại mật khẩu mới
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={100}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
          </button>
        </form>

        <button
          type="button"
          className="change-password-logout"
          onClick={logout}
          disabled={loading}
        >
          Đăng xuất
        </button>
      </section>
    </main>
  )
}

export default ChangePasswordPage
