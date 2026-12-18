
import { useEffect, useState } from 'react'
import './App.css'

interface ServicePackage {
  servicePackageId: number
  packageCode: string
  packageName: string
  description: string | null
  price: number
  billingCycle: string
  speedDescription: string | null
  contractDurationMonths: number | null
}

interface Service {
  serviceId: number
  serviceCode: string
  serviceName: string
  slug: string
  shortDescription: string | null
  description: string | null
  thumbnailUrl: string | null
  packages: ServicePackage[]
}

const API_URL = 'http://localhost:5054/api/services'

const serviceIcons: Record<string, string> = {
  INTERNET: '🌐',
  MYTV: '📺',
  VINAPHONE: '📱',
  FIXEDPHONE: '☎️',
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat('vi-VN').format(price) + 'đ'

function App() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await fetch(API_URL)

        if (!response.ok) {
          throw new Error(`Không thể tải dữ liệu dịch vụ (${response.status})`)
        }

        const data = await response.json()

        // Hỗ trợ cả dữ liệu dạng mảng và dạng { value: [...] }
        const serviceList = Array.isArray(data)
          ? data
          : Array.isArray(data.value)
            ? data.value
            : []

        setServices(serviceList)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Đã xảy ra lỗi khi kết nối máy chủ.',
        )
      } finally {
        setLoading(false)
      }
    }

    fetchServices()
  }, [])

  return (
    <div className="website">
      <div className="topbar">
        <div className="container topbar-content">
          <span>☎ Tổng đài hỗ trợ: 1800 1166</span>
          <span>Chăm sóc khách hàng 24/7</span>
        </div>
      </div>

      <header className="header">
        <div className="container header-content">
          <a href="#" className="brand">
            <span className="brand-symbol">VNPT</span>
            <span className="brand-caption">KẾT NỐI GIÁ TRỊ CUỘC SỐNG</span>
          </a>

          <nav className="navigation">
            <a className="active" href="#">Trang chủ</a>
            <a href="#dich-vu">Dịch vụ</a>
            <a href="#goi-cuoc">Gói cước</a>
            <a href="#gioi-thieu">Giới thiệu</a>
          </nav>

          <a href="#dich-vu" className="header-button">
            Khám phá dịch vụ
            <span>→</span>
          </a>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="container hero-content">
            <div className="hero-text">
              <div className="hero-label">
                <span className="status-dot"></span>
                CÔNG NGHỆ KẾT NỐI TƯƠNG LAI
              </div>

              <h1>
                Kết nối không giới hạn.
                <span> Kiến tạo tương lai số.</span>
              </h1>

              <p>
                Khám phá hệ sinh thái dịch vụ viễn thông với Internet
                tốc độ cao, truyền hình giải trí và các giải pháp
                kết nối dành cho mọi gia đình.
              </p>

              <div className="hero-actions">
                <a href="#dich-vu" className="primary-button">
                  Khám phá dịch vụ <span>→</span>
                </a>
                <a href="#gioi-thieu" className="secondary-button">
                  Tìm hiểu thêm
                </a>
              </div>

              <div className="hero-note">
                <span>✓</span> Kết nối ổn định
                <span>✓</span> Dịch vụ đa dạng
                <span>✓</span> Hỗ trợ tận tâm
              </div>
            </div>

            <div className="hero-visual">
              <div className="visual-orbit orbit-one"></div>
              <div className="visual-orbit orbit-two"></div>

              <div className="visual-main">
                <div className="visual-globe">🌐</div>
                <div className="visual-signal signal-one">✦</div>
                <div className="visual-signal signal-two">✦</div>
                <div className="visual-caption">
                  <strong>VNPT</strong>
                  <span>Kết nối mọi nhà</span>
                </div>
              </div>

              <div className="floating-card floating-top">
                <span className="floating-icon">⚡</span>
                <div>
                  <strong>Tốc độ vượt trội</strong>
                  <small>Trải nghiệm kết nối</small>
                </div>
              </div>

              <div className="floating-card floating-bottom">
                <span className="floating-icon">📡</span>
                <div>
                  <strong>Kết nối thông minh</strong>
                  <small>Cho cuộc sống số</small>
                </div>
              </div>
            </div>
          </div>
          <div className="hero-decoration"></div>
        </section>

        <section className="benefits-section">
          <div className="container benefits-grid">
            <div className="benefit-item">
              <span className="benefit-icon">🌐</span>
              <div>
                <strong>Internet tốc độ cao</strong>
                <small>Kết nối nhanh và ổn định</small>
              </div>
            </div>

            <div className="benefit-item">
              <span className="benefit-icon">📺</span>
              <div>
                <strong>Giải trí đa dạng</strong>
                <small>Nội dung dành cho gia đình</small>
              </div>
            </div>

            <div className="benefit-item">
              <span className="benefit-icon">📱</span>
              <div>
                <strong>Liên lạc linh hoạt</strong>
                <small>Kết nối mọi lúc mọi nơi</small>
              </div>
            </div>

            <div className="benefit-item">
              <span className="benefit-icon">🎧</span>
              <div>
                <strong>Hỗ trợ khách hàng</strong>
                <small>Đồng hành trong quá trình sử dụng</small>
              </div>
            </div>
          </div>
        </section>

        <section className="services-section" id="dich-vu">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="section-label">HỆ SINH THÁI DỊCH VỤ</span>
                <h2>Khám phá dịch vụ của chúng tôi</h2>
                <p>
                  Những giải pháp kết nối đáp ứng nhu cầu học tập,
                  làm việc và giải trí.
                </p>
              </div>
              <a href="#goi-cuoc" className="text-link">
                Xem gói cước <span>→</span>
              </a>
            </div>

            {loading && (
              <div className="message-box">
                <div className="loader"></div>
                <p>Đang tải danh sách dịch vụ...</p>
              </div>
            )}

            {!loading && error && (
              <div className="message-box error-message">
                <span>⚠️</span>
                <p>{error}</p>
                <small>
                  Hãy kiểm tra Backend API tại localhost:5054.
                </small>
              </div>
            )}

            {!loading && !error && services.length === 0 && (
              <div className="message-box">
                Chưa có dịch vụ nào được công bố.
              </div>
            )}

            {!loading && !error && services.length > 0 && (
              <div className="services-grid">
                {services.map((service) => (
                  <article className="service-card" key={service.serviceId}>
                    <div className="service-card-top">
                      <div className="service-icon">
                        {serviceIcons[service.serviceCode] ?? '✨'}
                      </div>
                      <span className="service-arrow">↗</span>
                    </div>

                    <h3>{service.serviceName}</h3>

                    <p>
                      {service.shortDescription ??
                        service.description ??
                        'Khám phá dịch vụ của chúng tôi.'}
                    </p>

                    <div className="service-card-footer">
                      <span>{service.packages.length} gói cước</span>
                      <a href={`#goi-cuoc-${service.slug}`}>
                        Khám phá <span>→</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="packages-section" id="goi-cuoc">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="section-label">LỰA CHỌN PHÙ HỢP</span>
                <h2>Các gói cước nổi bật</h2>
                <p>
                  Tham khảo các gói dịch vụ và lựa chọn giải pháp phù hợp.
                </p>
              </div>
            </div>

            {!loading && !error && services.length > 0 && (
              <div className="package-groups">
                {services.map((service) => (
                  <div
                    className="package-group"
                    id={`goi-cuoc-${service.slug}`}
                    key={service.serviceId}
                  >
                    <div className="package-group-heading">
                      <span className="package-group-icon">
                        {serviceIcons[service.serviceCode] ?? '✨'}
                      </span>
                      <h3>{service.serviceName}</h3>
                    </div>

                    <div className="packages-grid">
                      {service.packages.map((item) => (
                        <article
                          className="package-card"
                          key={item.servicePackageId}
                        >
                          <span className="package-tag">
                            {item.packageCode}
                          </span>

                          <h4>{item.packageName}</h4>
                          <p className="package-description">
                            {item.description}
                          </p>

                          <div className="package-price">
                            <strong>{formatPrice(item.price)}</strong>
                            <span>/ tháng</span>
                          </div>

                          <div className="package-details">
                            {item.speedDescription && (
                              <div>
                                <span>✓</span>
                                {item.speedDescription}
                              </div>
                            )}

                            {item.contractDurationMonths && (
                              <div>
                                <span>✓</span>
                                Thời hạn tham khảo: {item.contractDurationMonths} tháng
                              </div>
                            )}
                          </div>

                          <a href="#dang-ky" className="package-button">
                            Đăng ký tư vấn <span>→</span>
                          </a>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="demo-notice">
              * Giá cước và thông số trong website hiện là dữ liệu minh họa
              phục vụ mục đích xây dựng và trình diễn sản phẩm.
            </p>
          </div>
        </section>

        <section className="contact-section" id="dang-ky">
          <div className="container contact-content">
            <div>
              <span className="section-label">BẮT ĐẦU KẾT NỐI</span>
              <h2>Bạn đang tìm kiếm giải pháp phù hợp?</h2>
              <p>
                Khám phá các dịch vụ và gói cước để tìm lựa chọn phù hợp
                với nhu cầu của bạn.
              </p>
            </div>

            <a href="#dich-vu" className="contact-button">
              Xem dịch vụ ngay <span>→</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="footer" id="gioi-thieu">
        <div className="container footer-content">
          <div className="footer-brand">
            <span className="brand-symbol">VNPT</span>
            <p>KẾT NỐI GIÁ TRỊ CUỘC SỐNG</p>
            <small>
              Website mô phỏng giới thiệu dịch vụ và gói cước viễn thông.
            </small>
          </div>

          <div className="footer-info">
            <strong>Thông tin website</strong>
            <span>Giới thiệu dịch vụ</span>
            <span>Danh sách gói cước</span>
            <span>Thông tin liên hệ</span>
          </div>

          <div className="footer-info">
            <strong>Hỗ trợ khách hàng</strong>
            <span>Tư vấn dịch vụ</span>
            <span>Hướng dẫn đăng ký</span>
            <span>Chính sách dịch vụ</span>
          </div>
        </div>

        <div className="footer-bottom">
          © 2026 VNPT Website - Sản phẩm thực tập và học tập.
        </div>
      </footer>
    </div>
  )
}

export default App
