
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
    {
      label: 'ĐĂNG KÝ VÀ KHÁCH HÀNG',
      icon: '',
      section: 'ĐĂNG KÝ VÀ KHÁCH HÀNG',
    },
    { label: 'Theo dõi đăng ký', icon: '▤', path: '/quan-ly/dang-ky' },
{ label: 'Quản lý yêu cầu tư vấn', icon: '◇', path: '/quan-ly/tu-van' },
    { label: 'Quản lý khách hàng', icon: '♙' },
    {
      label: 'SẢN PHẨM DỊCH VỤ',
      icon: '',
      section: 'SẢN PHẨM DỊCH VỤ',
    },
    { label: 'Theo dõi dịch vụ và gói cước', icon: '◇' },
    { label: 'Tin tức và khuyến mãi', icon: '▧', path: '/quan-ly/tin-tuc' },
    {
      label: 'ĐIỀU HÀNH',
      icon: '',
      section: 'ĐIỀU HÀNH',
    },
    { label: 'Theo dõi nhân sự', icon: '♧' },
    { label: 'Điều phối công việc', icon: '⇄' },
    { label: 'Báo cáo hoạt động', icon: '▥' },
  ],

  EMPLOYEE: [
    { label: 'Tổng quan công việc', icon: '▦', path: '/nhan-vien', end: true },
    {
      label: 'KHÁCH HÀNG',
      icon: '',
      section: 'KHÁCH HÀNG',
    },
    { label: 'Tiếp nhận đăng ký', icon: '▤', path: '/nhan-vien/dang-ky' },
    { label: 'Quản lý khách hàng', icon: '♙', path: '/nhan-vien/khach-hang' },
    { label: 'Quản lý khách hàng', icon: '♙' },
    { label: 'Chăm sóc khách hàng', icon: '♡' },
    {
      label: 'TƯ VẤN',
      icon: '',
      section: 'TƯ VẤN',
    },
    { label: 'Quản lý yêu cầu tư vấn', icon: '◇', path: '/nhan-vien/tu-van' },
    { label: 'Tra cứu dịch vụ và gói cước', icon: '▣' },
    { label: 'Tin tức và khuyến mãi', icon: '▧', path: '/nhan-vien/tin-tuc' },
    { label: 'Theo dõi tiến độ đăng ký', icon: '◷' },
    {
      label: 'TÀI KHOẢN',
      icon: '',
      section: 'TÀI KHOẢN',
    },
    { label: 'Thông tin cá nhân', icon: '♧' },
  ],

  TECHNICIAN: [
    { label: 'Tổng quan công việc', icon: '▦', path: '/ky-thuat', end: true },
    {
      label: 'CÔNG VIỆC KỸ THUẬT',
      icon: '',
      section: 'CÔNG VIỆC KỸ THUẬT',
    },
    { label: 'Công việc được giao', icon: '▤' },
    { label: 'Lịch lắp đặt', icon: '◷' },
    { label: 'Thông tin khách hàng', icon: '♙' },
    {
      label: 'THÔNG TIN DỊCH VỤ',
      icon: '',
      section: 'THÔNG TIN DỊCH VỤ',
    },
    { label: 'Tra cứu dịch vụ và gói cước', icon: '◇' },
    {
      label: 'KẾT QUẢ CÔNG VIỆC',
      icon: '',
      section: 'KẾT QUẢ CÔNG VIỆC',
    },
    { label: 'Cập nhật tiến độ', icon: '⇄' },
    { label: 'Kết quả kỹ thuật', icon: '✓' },
    { label: 'Lịch sử công việc', icon: '▥' },
    {
      label: 'TÀI KHOẢN',
      icon: '',
      section: 'TÀI KHOẢN',
    },
    { label: 'Thông tin cá nhân', icon: '♧' },
  ],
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

              {item.path ? (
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
              ) : (
                <div
                  className="admin-menu-link"
                  title="Chức năng đang được triển khai"
                  style={{ opacity: 0.65, cursor: 'default' }}
                >
                  <span className="admin-menu-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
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

