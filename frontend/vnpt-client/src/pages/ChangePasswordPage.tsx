import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './ChangePasswordPage.css'

interface AccountProfile {
  staffAccountId: number
  username: string
  fullName: string
  email: string
  phoneNumber: string
  roleCode: string
  roleName: string
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
  lastLoginAt: string | null
}

interface ProfileResponse {
  staff: AccountProfile
}

const API_URL = 'http://localhost:5054/api/auth'

function formatDate(value: string | null | undefined) {
  if (!value) return 'Chưa có dữ liệu'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Chưa có dữ liệu'

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date)
}

function ChangePasswordPage() {
  const { staff, token, changePassword, logout } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<AccountProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const isFirstChange = staff?.mustChangePassword === true

  function getHomePath() {
    return staff?.roleCode === 'ADMIN' || staff?.roleCode === 'MANAGER'
      ? '/quan-tri'
      : '/nhan-vien'
  }

  useEffect(() => {
    let active = true

    async function loadProfile() {
      if (!token) {
        setProfileLoading(false)
        setProfileError('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.')
        return
      }

      setProfileLoading(true)
      setProfileError('')

      try {
        const response = await fetch(`${API_URL}/me`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json().catch(() => null)

        if (!response.ok) {
          throw new Error(
            data?.message || 'Không thể tải thông tin tài khoản.',
          )
        }

        const result = data as ProfileResponse

        if (!result.staff) {
          throw new Error('Dữ liệu tài khoản máy chủ trả về không hợp lệ.')
        }

        if (active) {
          setProfile(result.staff)
        }
      } catch (err) {
        if (active) {
          setProfileError(
            err instanceof Error
              ? err.message
              : 'Không thể tải thông tin tài khoản.',
          )
        }
      } finally {
        if (active) setProfileLoading(false)
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword) {
      setError('Vui lòng nhập mật khẩu hiện tại.')
      return
    }

    if (newPassword.length < 12 || newPassword.length > 100) {
      setError('Mật khẩu mới phải có từ 12 đến 100 ký tự.')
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

      setSuccess('Đổi mật khẩu thành công.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      setProfile((previous) =>
        previous
          ? { ...previous, mustChangePassword: false }
          : previous,
      )

      window.setTimeout(() => {
        navigate(getHomePath(), { replace: true })
      }, 1200)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể đổi mật khẩu.',
      )
    } finally {
      setLoading(false)
    }
  }

  function handleCancel() {
    navigate(getHomePath(), { replace: true })
  }

  function handleLogout() {
    const confirmed = window.confirm(
      'Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?',
    )

    if (!confirmed) return

    logout()
    navigate('/quan-tri/dang-nhap', { replace: true })
  }

  const roleName = profile?.roleName || staff?.roleName || 'Chưa xác định'

  return (
    <section className="account-settings-page">
      <div className="account-settings-heading">
        <div>
          <span className="account-settings-eyebrow">
            QUẢN LÝ TÀI KHOẢN
          </span>
          <h1>{isFirstChange ? 'Thiết lập tài khoản' : 'Cài đặt tài khoản'}</h1>
          <p>
            Xem thông tin cá nhân, kiểm tra bảo mật và quản lý mật khẩu đăng nhập.
          </p>
        </div>
      </div>

      {isFirstChange && (
        <div className="account-settings-notice">
          Bạn đang sử dụng mật khẩu tạm. Vui lòng đổi mật khẩu mới để tiếp tục sử dụng hệ thống.
        </div>
      )}

      <div className="account-settings-grid">
        <div className="account-settings-main">
          <section className="account-settings-card">
            <div className="account-settings-card-heading">
              <div className="account-settings-icon">👤</div>
              <div>
                <h2>Thông tin cá nhân</h2>
                <p>Thông tin tài khoản nhân sự đang đăng nhập.</p>
              </div>
            </div>

            {profileLoading && (
              <div className="account-settings-loading">
                Đang tải thông tin tài khoản...
              </div>
            )}

            {profileError && (
              <div className="account-settings-message error" role="alert">
                {profileError}
              </div>
            )}

            {profile && (
              <>
                <div className="account-profile-identity">
                  <div className="account-profile-avatar">
                    {(profile.fullName || 'N').trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="account-profile-name">
                    <strong>{profile.fullName}</strong>
                    <span>{roleName}</span>
                  </div>
                  <span
                    className={`account-profile-status ${profile.isActive ? 'active' : 'inactive'}`}
                  >
                    {profile.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                  </span>
                </div>

                <div className="account-profile-details">
                  <div className="account-profile-item">
                    <span>Mã tài khoản</span>
                    <strong>#{profile.staffAccountId}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Tên đăng nhập</span>
                    <strong>{profile.username || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Họ và tên</span>
                    <strong>{profile.fullName || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Email</span>
                    <strong>{profile.email || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Số điện thoại</span>
                    <strong>{profile.phoneNumber || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Vai trò</span>
                    <strong>{roleName}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Ngày tạo tài khoản</span>
                    <strong>{formatDate(profile.createdAt)}</strong>
                  </div>
                  <div className="account-profile-item">
                    <span>Đăng nhập gần nhất</span>
                    <strong>{formatDate(profile.lastLoginAt)}</strong>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="account-settings-card account-security-card">
            <div className="account-settings-card-heading">
              <div className="account-settings-icon">🛡️</div>
              <div>
                <h2>Bảo mật tài khoản</h2>
                <p>Kiểm tra trạng thái bảo mật và thay đổi mật khẩu.</p>
              </div>
            </div>

            <div className="account-security-row">
              <div>
                <strong>Trạng thái tài khoản</strong>
                <span>Trạng thái sử dụng tài khoản nội bộ</span>
              </div>
              <span className="account-security-value">
                {profileLoading
                  ? 'Đang kiểm tra'
                  : profile?.isActive
                    ? 'Đang hoạt động'
                    : 'Không hoạt động'}
              </span>
            </div>

            <div className="account-security-row">
              <div>
                <strong>Mật khẩu đăng nhập</strong>
                <span>
                  {profile?.mustChangePassword
                    ? 'Bạn cần thay mật khẩu tạm'
                    : 'Tài khoản đã hoàn tất đổi mật khẩu bắt buộc'}
                </span>
              </div>
              <span
                className={`account-security-value ${profile?.mustChangePassword ? 'warning' : 'secure'}`}
              >
                {profile?.mustChangePassword
                  ? 'Cần cập nhật'
                  : profileLoading
                    ? 'Đang kiểm tra'
                    : 'Đã thiết lập'}
              </span>
            </div>
          </section>

          <section className="account-settings-card">
            <div className="account-settings-card-heading">
              <div className="account-settings-icon">🔐</div>
              <div>
                <h2>Thay đổi mật khẩu</h2>
                <p>
                  Xin chào <strong>{profile?.fullName || staff?.fullName || 'nhân viên'}</strong>.
                  {' '}Bạn có thể cập nhật mật khẩu đăng nhập tại đây.
                </p>
              </div>
            </div>

            <div className="account-settings-requirements">
              <strong>Yêu cầu mật khẩu mới</strong>
              <ul>
                <li>Tối thiểu 12 ký tự, tối đa 100 ký tự.</li>
                <li>Không được trùng với mật khẩu hiện tại.</li>
                <li>Nhập lại chính xác ở ô xác nhận.</li>
              </ul>
            </div>

            {error && (
              <div className="account-settings-message error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="account-settings-message success" role="status">
                {success} Đang chuyển về trang làm việc...
              </div>
            )}

            <form className="account-settings-form" onSubmit={handleSubmit}>
              <div className="account-settings-field">
                <label htmlFor="current-password">Mật khẩu hiện tại</label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Nhập mật khẩu đang sử dụng"
                  required
                />
              </div>

              <div className="account-settings-field">
                <label htmlFor="new-password">Mật khẩu mới</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={100}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Nhập mật khẩu mới"
                  required
                />
              </div>

              <div className="account-settings-field">
                <label htmlFor="confirm-password">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={100}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                />
              </div>

              <div className="account-settings-actions">
                {!isFirstChange && (
                  <button
                    type="button"
                    className="account-settings-cancel"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    Quay lại
                  </button>
                )}

                <button
                  type="submit"
                  className="account-settings-submit"
                  disabled={loading || !!success}
                >
                  {loading ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="account-settings-side">
          <section className="account-settings-card account-activity-card">
            <div className="account-settings-card-heading">
              <div className="account-settings-icon">🕒</div>
              <div>
                <h2>Hoạt động</h2>
                <p>Thông tin phiên đăng nhập.</p>
              </div>
            </div>

            <div className="account-activity-item">
              <span>Lần đăng nhập gần nhất</span>
              <strong>{formatDate(profile?.lastLoginAt)}</strong>
            </div>

            <div className="account-activity-item">
              <span>Ngày tạo tài khoản</span>
              <strong>{formatDate(profile?.createdAt)}</strong>
            </div>
          </section>

          <section className="account-settings-card account-logout-card">
            <h2>Đăng xuất</h2>
            <p>
              Kết thúc phiên làm việc hiện tại trên hệ thống quản trị VNPT.
            </p>
            <button
              type="button"
              className="account-settings-logout"
              onClick={handleLogout}
              disabled={loading}
            >
              Đăng xuất khỏi hệ thống
            </button>
          </section>
        </aside>
      </div>
    </section>
  )
}

export default ChangePasswordPage
