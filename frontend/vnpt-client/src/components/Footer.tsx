
import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-content">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-symbol">VNPT</span>
          </Link>

          <p>KẾT NỐI GIÁ TRỊ CUỘC SỐNG</p>

          <small>
            Website mô phỏng giới thiệu dịch vụ và gói cước viễn thông.
          </small>
        </div>

        <div className="footer-info">
          <strong>Thông tin website</strong>
          <Link to="/">Trang chủ</Link>
          <Link to="/dich-vu">Danh sách dịch vụ</Link>
          <Link to="/tin-tuc">Tin tức – Khuyến mãi</Link>
        </div>

        <div className="footer-info">
          <strong>Hỗ trợ khách hàng</strong>
          <Link to="/dang-ky">Đăng ký dịch vụ</Link>
          <Link to="/diem-giao-dich">Điểm giao dịch</Link>
          <span>Tổng đài: 1800 1166</span>
        </div>
      </div>

      <div className="footer-bottom">
        © 2026 VNPT Website - Sản phẩm thực tập và học tập.
      </div>
    </footer>
  )
}

export default Footer
