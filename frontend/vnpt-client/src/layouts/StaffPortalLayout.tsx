import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import '../pages/admin/Admin.css'

type MenuItem = {
  label: string
  icon: string
  path?: string
  section?: string
  end?: boolean
}

const roleMenus: Record<string, MenuItem[]> = {
  MANAGER: [
    { label: 'Tổng quan', icon: '▦', path: '/quan-ly', end: true },
    { label: 'ĐĂNG KÝ VÀ KHÁCH HÀNG', icon: '', section: 'ĐĂNG KÝ VÀ KHÁCH HÀNG' },
    { label: 'Theo dõi đăng ký', icon: '▤', path: '/quan-ly/dang-ky' },
    { label: 'Quản lý yêu cầu tư vấn', icon: '◇', path: '/quan-ly/tu-van' },
    { label: 'SẢN PHẨM DỊCH VỤ', icon: '', section: 'SẢN PHẨM DỊCH VỤ' },
    { label: 'Tin tức và khuyến mãi', icon: '▧', path: '/quan-ly/tin-tuc' },
  ],

  EMPLOYEE: [
    { label: 'Tổng quan công việc', icon: '▦', path: '/nhan-vien', end: true },
    { label: 'KHÁCH HÀNG', icon: '', section: 'KHÁCH HÀNG' },
    { label: 'Tiếp nhận đăng ký', icon: '▤', path: '/nhan-vien/dang-ky' },
    { label: 'Quản lý khách hàng', icon: '♙', path: '/nhan-vien/khach-hang' },
    { label: 'Quản lý thuê bao', icon: '◷', path: '/nhan-vien/thue-bao' },
    { label: 'TƯ VẤN VÀ HỖ TRỢ', icon: '', section: 'TƯ VẤN VÀ HỖ TRỢ' },
    { label: 'Quản lý yêu cầu tư vấn', icon: '◇', path: '/nhan-vien/tu-van' },
    { label: 'Trả lời Live Chat', icon: '☏', path: '/nhan-vien/live-chat' },
    { label: 'Tin tức và khuyến mãi', icon: '▧', path: '/nhan-vien/tin-tuc' },
    { label: 'TÀI KHOẢN', icon: '', section: 'TÀI KHOẢN' },
    { label: 'Cài đặt tài khoản', icon: '⚙', path: '/nhan-vien/cai-dat/tai-khoan' },
  ],

  TECHNICIAN: [],
}

const roleTitles: Record<string, string> = {
  MANAGER: 'Quản lý',
  EMPLOYEE: 'Nhân viên',
  TECHNICIAN: 'Kỹ thuật viên',
}

const rolePortalNames: Record<string, string> = {
  MANAGER: 'MANAGER PORTAL',
  EMPLOYEE: 'EMPLOYEE PORTAL',
  TECHNICIAN: 'TECHNICAL PORTAL',
}

export default function StaffPortalLayout() {
  const { staff, logout } = useAuth()
  const navigate = useNavigate()

  const roleCode = staff?.roleCode ?? 'EMPLOYEE'
  const roleTitle = roleTitles[roleCode] ?? 'Nhân viên'
  const menu = roleMenus[roleCode] ?? roleMenus.EMPLOYEE

  function handleLogout() {
    logout()
    navigate('/quan-tri/dang-nhap', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <span className="admin-brand-symbol">VN</span>
          <span>
            <strong>VNPT</strong>
            <small>{rolePortalNames[roleCode] ?? 'STAFF PORTAL'}</small>
          </span>
        </div>

        <div className="admin-sidebar-caption">
          KHÔNG GIAN LÀM VIỆC
        </div>

        <nav className="admin-sidebar-menu">
          {menu.map((item, index) => (
            <div key={`${item.label}-${index}`}>
              {item.section && (
                <div className="admin-sidebar-caption">
                  {item.section}
                </div>
              )}

              {item.path && (
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `admin-menu-link${isActive ? ' active' : ''}`
                  }
                >
                  <span className="admin-menu-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              )}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-user">
            <div className="admin-avatar">
              {(staff?.fullName || 'N').trim().charAt(0).toUpperCase()}
            </div>

            <div className="admin-user-info">
              <strong>{staff?.fullName || 'Nhân viên'}</strong>
              <small>{roleTitle}</small>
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
            <strong>Hệ thống làm việc nội bộ</strong>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-online-dot" />
            <span>{roleTitle}</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}