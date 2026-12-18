
import { Link, NavLink } from 'react-router-dom'

function Header() {
  return (
    <>
      <div className="topbar">
        <div className="container topbar-content">
          <span>☎ Tổng đài hỗ trợ: 1800 1166</span>
          <span>Chăm sóc khách hàng 24/7</span>
        </div>
      </div>

      <header className="header">
        <div className="container header-content">
          <Link to="/" className="brand">
            <span className="brand-symbol">VNPT</span>
            <span className="brand-caption">
              KẾT NỐI GIÁ TRỊ CUỘC SỐNG
            </span>
          </Link>

          <nav className="navigation">
            <NavLink to="/" end>
              Trang chủ
            </NavLink>
            <NavLink to="/gioi-thieu">
  Giới thiệu 
</NavLink>

            <NavLink to="/dich-vu">
              Dịch vụ
            </NavLink>

            <NavLink to="/diem-giao-dich">
              Điểm giao dịch
            </NavLink>

            <NavLink to="/tin-tuc">
              Tin tức – Khuyến mãi
            </NavLink>
          </nav>

          <Link to="/quan-tri/dang-nhap" className="header-button">
            Đăng nhập CBNV
            <span>→</span>
          </Link>
        </div>
      </header>
    </>
  )
}

export default Header
