import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import '../pages/admin/Admin.css'

function AdminLayout() {
  const { staff, logout } = useAuth()
  const navigate = useNavigate()

  const isAdmin = staff?.roleCode === 'ADMIN'

  const menuItems = [
    { to: '/quan-tri', label: 'Tổng quan', icon: '▦', end: true },
    { to: '/quan-tri/dang-ky', label: 'Tiếp nhận đăng ký', icon: '▤' },
    { to: '/quan-tri/khach-hang', label: 'Quản lý khách hàng', icon: '♙' },
    { to: '/quan-tri/thue-bao', label: 'Quản lý thuê bao', icon: '◷' },
    { to: '/quan-tri/tu-van', label: 'Quản lý yêu cầu tư vấn', icon: '◇' },
    { to: '/quan-tri/live-chat', label: 'Quản lý Live Chat', icon: '☏' },
    { to: '/quan-tri/tin-tuc', label: 'Tin tức & khuyến mãi', icon: '▧' },
    { to: '/quan-tri/hieu-suat-nhan-vien', label: 'Nhân sự & hiệu suất', icon: '♧' },
    ...(isAdmin
      ? [
          { to: '/quan-tri/dich-vu', label: 'Dịch vụ & gói cước', icon: '◇' },
          { to: '/quan-tri/nhan-vien', label: 'Quản lý nhân viên', icon: '♙' },
        ]
      : []),
  ]

  function handleLogout() {
    logout()
    navigate('/quan-tri/dang-nhap', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          
          <span>
            <strong>VNPT</strong>
            <small>{isAdmin ? 'ADMIN PORTAL' : 'MANAGER PORTAL'}</small>
          </span>
        </div>

        <div className="admin-sidebar-caption">QUẢN LÝ HỆ THỐNG</div>

        <nav className="admin-sidebar-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `admin-menu-link${isActive ? ' active' : ''}`
              }
            >
              <span className="admin-menu-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="admin-sidebar-caption account-menu-caption">
            TÀI KHOẢN
          </div>

          <NavLink
            to="/quan-tri/cai-dat/tai-khoan"
            className={({ isActive }) =>
              `admin-menu-link${isActive ? ' active' : ''}`
            }
          >
            <span className="admin-menu-icon">⚙</span>
            <span>Cài đặt tài khoản</span>
          </NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-user">
            <div className="admin-avatar">
              {(staff?.fullName || 'N').trim().charAt(0).toUpperCase()}
            </div>

            <div className="admin-user-info">
              <strong>{staff?.fullName || 'Nhân viên'}</strong>
              <small>{isAdmin ? 'Quản trị viên' : 'Quản lý'}</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={handleLogout}
          >
            ↪ Đăng xuất
          </button>

          <a href="/" className="admin-back-website">
            ← Xem website
          </a>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">VNPT WEBSITE</span>
            <strong>{isAdmin ? 'Hệ thống quản trị' : 'Khu vực quản lý'}</strong>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-online-dot" />
            <span>Đang hoạt động</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout


