import { Link } from 'react-router-dom'
import './AboutPage.css'

const businessAreas = [
  {
    number: '01',
    icon: '🌐',
    title: 'Hạ tầng viễn thông',
    description:
      'Phát triển hạ tầng mạng và kết nối viễn thông, phục vụ nhu cầu liên lạc và truy cập Internet.',
  },
  {
    number: '02',
    icon: '📡',
    title: 'Internet và truyền hình',
    description:
      'Cung cấp Internet băng rộng, truyền hình và các dịch vụ giải trí số cho gia đình.',
  },
  {
    number: '03',
    icon: '📱',
    title: 'Dịch vụ di động',
    description:
      'Mang đến các giải pháp liên lạc di động và dịch vụ số trên nền tảng mạng viễn thông.',
  },
  {
    number: '04',
    icon: '🏢',
    title: 'Giải pháp số cho doanh nghiệp',
    description:
      'Đồng hành cùng tổ chức, doanh nghiệp trong kết nối, quản trị và chuyển đổi số.',
  },
]

const values = [
  {
    icon: '🤝',
    title: 'Khách hàng là trung tâm',
    description:
      'Lấy nhu cầu và trải nghiệm khách hàng làm trọng tâm trong quá trình cung cấp dịch vụ.',
  },
  {
    icon: '💡',
    title: 'Đổi mới và sáng tạo',
    description:
      'Không ngừng cải tiến công nghệ, sản phẩm và chất lượng phục vụ.',
  },
  {
    icon: '🔗',
    title: 'Kết nối hệ sinh thái',
    description:
      'Kết hợp hạ tầng viễn thông với các nền tảng và giải pháp số.',
  },
]

function AboutPage() {
  return (
    <div className="about-page">
      <section className="about-hero">
        <div className="container about-hero-content">
          <div className="about-hero-text">
            <span className="about-eyebrow">GIỚI THIỆU VNPT</span>
            <h1>Kết nối giá trị cuộc sống</h1>
            <p>
              VNPT đồng hành cùng khách hàng trong hành trình kết nối,
              tiếp cận công nghệ và tận hưởng những tiện ích của cuộc sống số.
            </p>
            <div className="about-hero-actions">
              <Link to="/dich-vu" className="about-primary-button">
                Khám phá dịch vụ <span>→</span>
              </Link>
              <Link to="/diem-giao-dich" className="about-outline-button">
                Tìm điểm giao dịch
              </Link>
            </div>
          </div>

        <div className="about-hero-visual">
  <img
    src="/images/vnpt-xgspon-hero.jpg"
    alt="Dịch vụ Internet cáp quang XGSPON của VNPT"
    className="about-hero-image"
  />
  <div className="about-hero-image-label">
    <strong>Công nghệ kết nối tương lai</strong>
    <span>Internet tốc độ cao – Kết nối mọi trải nghiệm</span>
  </div>
</div>
        </div>
      </section>

      <section className="about-intro-section">
        <div className="container about-intro-grid">
          <div className="about-section-heading">
            <span className="about-eyebrow">VỀ CHÚNG TÔI</span>
            <h2>Đưa công nghệ đến gần hơn với mọi người</h2>
          </div>
          <div className="about-intro-copy">
            <p>
              Tập đoàn Bưu chính Viễn thông Việt Nam (VNPT) là doanh nghiệp
              hoạt động trong lĩnh vực bưu chính, viễn thông và công nghệ
              thông tin tại Việt Nam.
            </p>
            <p>
              Với định hướng phát triển hạ tầng số và cung cấp các giải pháp
              công nghệ, VNPT hướng tới việc đáp ứng nhu cầu kết nối, học tập,
              làm việc, giải trí và phát triển của khách hàng cá nhân cũng như
              doanh nghiệp.
            </p>
          </div>
        </div>
      </section>
<section className="about-gallery-section">
  <div className="container">
    <div className="about-centered-heading">
      <span className="about-eyebrow">VNPT TRONG CUỘC SỐNG</span>
      <h2>Công nghệ hiện diện trong mọi kết nối</h2>
      <p>
        Từ Internet gia đình đến hạ tầng viễn thông và các hoạt động
        đồng hành cùng cộng đồng.
      </p>
    </div>

    <div className="about-gallery-grid">
      <article className="about-gallery-card about-gallery-large">
        <img
          src="/images/vnpt-internet-tv.jpg"
          alt="Gia đình sử dụng Internet và truyền hình VNPT"
        />
        <div className="about-gallery-caption">
          <span>01</span>
          <h3>Internet và truyền hình</h3>
          <p>Kết nối học tập, làm việc và giải trí tại nhà</p>
        </div>
      </article>

      <article className="about-gallery-card">
        <img
          src="/images/vnpt-cong-dong.jpg"
          alt="Hoạt động hỗ trợ cộng đồng của VNPT"
        />
        <div className="about-gallery-caption">
          <span>02</span>
          <h3>Đồng hành cùng cộng đồng</h3>
          <p>Chung tay duy trì kết nối và hỗ trợ người dân</p>
        </div>
      </article>

     <article className="about-gallery-card">
  <img
    src="/images/vnpt-reason-network.png"
    alt="Hạ tầng mạng VNPT"
  />
  <div className="about-gallery-caption">
    <span>03</span>
    <h3>Hạ tầng mạng</h3>
    <p>Phát triển hạ tầng viễn thông và kết nối số</p>
  </div>
</article>
    </div>
  </div>
</section>
      <section className="about-business-section">
        <div className="container">
          <div className="about-centered-heading">
            <span className="about-eyebrow">LĨNH VỰC HOẠT ĐỘNG</span>
            <h2>Hệ sinh thái dịch vụ VNPT</h2>
            <p>
              Các lĩnh vực dịch vụ phục vụ nhu cầu kết nối và phát triển trong
              môi trường số.
            </p>
          </div>

          <div className="about-business-grid">
            {businessAreas.map((item) => (
              <article className="about-business-card" key={item.number}>
                <div className="about-card-top">
                  <span className="about-business-icon">{item.icon}</span>
                  <span className="about-card-number">{item.number}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-values-section">
        <div className="container">
          <div className="about-centered-heading">
            <span className="about-eyebrow">ĐỊNH HƯỚNG PHÁT TRIỂN</span>
            <h2>Giá trị hướng đến khách hàng</h2>
            <p>
              Lấy chất lượng dịch vụ, công nghệ và sự tin tưởng làm nền tảng
              cho hành trình phát triển.
            </p>
          </div>

          <div className="about-values-grid">
            {values.map((item) => (
              <article className="about-value-card" key={item.title}>
                <span>{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-cta-section">
        <div className="container about-cta-content">
          <div>
            <span className="about-eyebrow">CÙNG VNPT KẾT NỐI</span>
            <h2>Khám phá dịch vụ phù hợp với bạn</h2>
            <p>
              Tìm hiểu các gói Internet, truyền hình và dịch vụ viễn thông
              đang được cung cấp.
            </p>
          </div>
          <Link to="/dich-vu" className="about-primary-button">
            Xem dịch vụ ngay <span>→</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

export default AboutPage
