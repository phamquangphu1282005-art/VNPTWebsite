
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './HomePage.css'
import {
  getServices,
  serviceIcons,
  formatPrice,
  type Service,
} from '../services/api'
type HomePost = {
  postId: number
  category: string
  title: string
  slug: string
  shortDescription: string | null
  thumbnailUrl: string | null
  isFeatured: boolean
  publishedAt: string | null
}

type HomePostsResponse = {
  items?: HomePost[]
}

// DANH SÁCH BANNER TRANG CHỦ
// Muốn thêm banner, chỉ cần thêm một phần tử vào danh sách này.
const homeBanners = [
  {
    id: 1,
    image: '/images/banners/banner%20-3.jpg',
    alt: 'VNPT - Banner 1',
  },
  {
    id: 2,
    image: '/images/banners/banner-2.jpg',
    alt: 'VNPT - Banner 2',
  },
]

function formatHomePostDate(value: string | null) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function HomePage() {
  const [homeServices, setHomeServices] = useState<Service[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')

  const [homePosts, setHomePosts] = useState<HomePost[]>([])
  const [postsLoading, setPostsLoading] = useState(true)

  const [activeBanner, setActiveBanner] = useState(0)

  // TỰ ĐỘNG CHUYỂN BANNER SAU 5 GIÂY
  useEffect(() => {
    if (homeBanners.length <= 1) return

    const timer = window.setInterval(() => {
      setActiveBanner(current =>
        (current + 1) % homeBanners.length
      )
    }, 5000)

    return () => window.clearInterval(timer)
  }, [])

  // CHUYỂN BANNER TRƯỚC
  const previousBanner = () => {
    setActiveBanner(current =>
      (current - 1 + homeBanners.length) % homeBanners.length
    )
  }

  // CHUYỂN BANNER TIẾP THEO
  const nextBanner = () => {
    setActiveBanner(current =>
      (current + 1) % homeBanners.length
    )
  }

  // TẢI TIN TỨC
  useEffect(() => {
    const controller = new AbortController()

    async function loadHomePosts() {
      try {
        const response = await fetch(
          'http://localhost:5054/api/posts?page=1&pageSize=8',
          { signal: controller.signal }
        )

        if (!response.ok) {
          throw new Error('Không tải được tin tức')
        }

        const data: HomePostsResponse = await response.json()

        setHomePosts(
          Array.isArray(data.items) ? data.items : []
        )
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('Home news:', error)
        }
      } finally {
        if (!controller.signal.aborted) {
          setPostsLoading(false)
        }
      }
    }

    loadHomePosts()

    return () => controller.abort()
  }, [])

  // TẢI DỊCH VỤ
  useEffect(() => {
    let isMounted = true

    async function loadHomeServices() {
      try {
        const data = await getServices()

        if (isMounted) {
setHomeServices(data.slice(0, 2))        }
      } catch (error) {
        if (isMounted) {
          setServicesError(
            error instanceof Error
              ? error.message
              : 'Không thể tải danh sách dịch vụ.'
          )
        }
      } finally {
        if (isMounted) {
          setServicesLoading(false)
        }
      }
    }

    loadHomeServices()

    return () => {
      isMounted = false
    }
  }, [])

  const featuredHomePost =
    homePosts.find(post => post.category === 'Promotion' && post.isFeatured) ||
    homePosts.find(post => post.isFeatured) ||
    homePosts[0] ||
    null

  const otherHomePosts = homePosts
    .filter(post => post.postId !== featuredHomePost?.postId)
    .slice(0, 3)

  return (
    <>
      {/* BANNER SLIDESHOW */}
      {homeBanners.length > 0 && (
        <section className="home-banner-section">
          <div className="home-banner-slider">
            {homeBanners.map((banner, index) => (
              <div
                key={banner.id}
                className={`home-banner-slide ${
                  activeBanner === index ? 'active' : ''
                }`}
                aria-hidden={activeBanner !== index}
              >
                <img
                  src={banner.image}
                  alt={banner.alt}
                  className="home-banner-image"
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              </div>
            ))}

            {homeBanners.length > 1 && (
              <>
                <button
                  type="button"
                  className="home-banner-arrow home-banner-prev"
                  onClick={previousBanner}
                  aria-label="Banner trước"
                >
                  &#10094;
                </button>

                <button
                  type="button"
                  className="home-banner-arrow home-banner-next"
                  onClick={nextBanner}
                  aria-label="Banner tiếp theo"
                >
                  &#10095;
                </button>

                <div className="home-banner-dots">
                  {homeBanners.map((banner, index) => (
                    <button
                      key={banner.id}
                      type="button"
                      className={`home-banner-dot ${
                        activeBanner === index ? 'active' : ''
                      }`}
                      onClick={() => setActiveBanner(index)}
                      aria-label={`Chuyển đến banner ${index + 1}`}
                      aria-current={activeBanner === index ? 'true' : undefined}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

        {/* GIỚI THIỆU VNPT */}
      <section className="home-about-section">
        <div className="container home-about-container">
          <div className="home-about-image">
            <img
              src="/images/vnpt-xgspon-hero.jpg"
              alt="Hạ tầng Internet và công nghệ VNPT"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          
          </div>

          <div className="home-about-content">
            <span className="home-about-label">
              KHÁM PHÁ VNPT
            </span>

            <h2>
              Kết nối giá trị cuộc sống,
              <span> kiến tạo tương lai số</span>
            </h2>

            <p>
              Tập đoàn Bưu chính Viễn thông Việt Nam (VNPT)
              không ngừng phát triển hạ tầng viễn thông,
              công nghệ thông tin và các nền tảng số.
              Chúng tôi đồng hành cùng khách hàng trong
              học tập, làm việc, giải trí và cuộc sống.
            </p>

            <div className="home-about-highlights">
              <div>
                <strong>01</strong>
                <span>Hạ tầng viễn thông</span>
              </div>
              <div>
                <strong>02</strong>
                <span>Dịch vụ số hiện đại</span>
              </div>
              <div>
                <strong>03</strong>
                <span>Giải pháp doanh nghiệp</span>
              </div>
            </div>

            <Link to="/gioi-thieu" className="home-about-button">
              Tìm hiểu về VNPT <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* DỊCH VỤ NỔI BẬT */}
      <section className="services-section home-services-section">
        <div className="container">
          <div className="section-heading home-services-heading">
            <div>
              <span className="section-label">HỆ SINH THÁI VNPT</span>
              <h2>Dịch vụ nổi bật</h2>
              <p>
                Từ Internet tốc độ cao đến truyền hình giải trí và các
                giải pháp viễn thông, VNPT mang đến trải nghiệm kết nối
                tiện ích cho gia đình và doanh nghiệp.
              </p>
            </div>

            <Link to="/dich-vu" className="text-link">
              Khám phá tất cả dịch vụ →
            </Link>
          </div>

          {servicesLoading ? (
            <div className="message-box">
              <div className="loader"></div>
              <p>Đang tải dịch vụ...</p>
            </div>
          ) : servicesError ? (
            <div className="message-box error-message">
              Không thể tải danh sách dịch vụ.
            </div>
          ) : homeServices.length === 0 ? (
            <div className="message-box">
              Các dịch vụ đang được cập nhật.
            </div>
          ) : (
           
<div className="home-service-groups">
  {homeServices.map(service => {
    const featuredPackages = service.packages?.slice(0, 3) ?? []

    return (
      <section
        className="home-service-group"
        key={service.serviceId}
      >
        <div className="home-service-group-heading">
          <div className="home-service-title">
            <span className="home-service-icon">
              {serviceIcons[service.serviceCode] ?? '✨'}
            </span>

            <div>
              <h3>{service.serviceName}</h3>
              <p>
                {service.shortDescription ||
                  'Khám phá các gói cước phù hợp với nhu cầu của bạn.'}
              </p>
            </div>
          </div>

          <Link
            to={`/dich-vu/${service.slug}`}
            className="home-service-view-all"
          >
            Xem tất cả gói →
          </Link>
        </div>

        {featuredPackages.length > 0 ? (
          <div className="home-package-grid">
            {featuredPackages.map((item, index) => (
              <article
                className={`home-package-card ${
                  index === 1 ? 'home-package-card-featured' : ''
                }`}
                key={item.servicePackageId}
              >
                {item.thumbnailUrl && (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.packageName}
                    className="home-package-image"
                    loading="lazy"
                    onError={event => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                )}

                <div className="home-package-content">
                  <span className="home-package-code">
                    {item.packageCode}
                  </span>

                  <h4>{item.packageName}</h4>

                  {item.speedDescription && (
                    <p className="home-package-speed">
                      {item.speedDescription}
                    </p>
                  )}

                  <div className="home-package-price">
                    {formatPrice(item.price)}
                    <small>
                      {item.billingCycle
                        ? ` / ${item.billingCycle}`
                        : ''}
                    </small>
                  </div>

                  {item.durationOptions?.length > 0 && (
                    <div className="home-package-durations">
                      <span>Thời hạn đăng ký:</span>
                      <div>
                        {item.durationOptions.map(option => (
                          <span key={option.durationMonths}>
                            {option.durationMonths} tháng
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {item.description && (
                    <p className="home-package-description">
                      {item.description}
                    </p>
                  )}

                  <Link
                    to={`/dich-vu/${service.slug}/goi/${item.servicePackageId}`}
                    className="home-package-button"
                  >
                    Xem chi tiết gói →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="home-package-empty">
            Dịch vụ đang cập nhật các gói cước.
          </p>
        )}
      </section>
    )
  })}
</div>

          )}
        </div>
      </section>

      {/* TIN TỨC VÀ KHUYẾN MÃI */}
      <section className="home-news-section">
        <div className="container">
          <div className="home-news-heading">
            <div>
              <span className="home-news-eyebrow">
                CẬP NHẬT TỪ VNPT
              </span>
              <h2>Tin tức & Khuyến mãi</h2>
              <p>
                Khám phá tin tức mới nhất và những ưu đãi dành cho khách hàng.
              </p>
            </div>

            <Link to="/tin-tuc" className="home-news-view-all">
              Xem tất cả tin tức <span>→</span>
            </Link>
          </div>

          {postsLoading ? (
            <div className="home-news-empty">
              Đang tải tin tức và chương trình khuyến mãi...
            </div>
          ) : homePosts.length === 0 ? (
            <div className="home-news-empty">
              Tin tức và chương trình khuyến mãi đang được cập nhật.
              <Link to="/tin-tuc"> Xem trang tin tức →</Link>
            </div>
          ) : (
            <>
              {featuredHomePost && (
                <article className="home-news-featured">
                  <Link
                    to="/tin-tuc"
                    className="home-news-featured-image"
                  >
                    {featuredHomePost.thumbnailUrl ? (
                      <img
                        src={featuredHomePost.thumbnailUrl}
                        alt={featuredHomePost.title}
                      />
                    ) : (
                      <span className="home-news-image-placeholder">
                        VNPT
                      </span>
                    )}
                    <span className="home-news-featured-tag">
                      {featuredHomePost.category === 'Promotion'
                        ? 'KHUYẾN MÃI NỔI BẬT'
                        : 'TIN TỨC NỔI BẬT'}
                    </span>
                  </Link>

                  <div className="home-news-featured-content">
                    <span className="home-news-category">
                      {featuredHomePost.category === 'Promotion'
                        ? 'Khuyến mãi'
                        : 'Tin tức VNPT'}
                    </span>

                    <time>
                      {formatHomePostDate(featuredHomePost.publishedAt)}
                    </time>

                    <h3>{featuredHomePost.title}</h3>

                    <p>
                      {featuredHomePost.shortDescription ||
                        'Cập nhật thông tin mới nhất từ VNPT.'}
                    </p>

                    <Link to="/tin-tuc" className="home-news-read-more">
                      Xem chi tiết <span>→</span>
                    </Link>
                  </div>
                </article>
              )}

              {otherHomePosts.length > 0 && (
                <div className="home-news-grid">
                  {otherHomePosts.map(post => (
                    <article className="home-news-card" key={post.postId}>
                      <Link to="/tin-tuc" className="home-news-card-image">
                        {post.thumbnailUrl ? (
                          <img
                            src={post.thumbnailUrl}
                            alt={post.title}
                            loading="lazy"
                          />
                        ) : (
                          <span className="home-news-image-placeholder">
                            VNPT
                          </span>
                        )}
                      </Link>

                      <div className="home-news-card-content">
                        <div className="home-news-card-meta">
                          <span className="home-news-category">
                            {post.category === 'Promotion'
                              ? 'Khuyến mãi'
                              : 'Tin tức'}
                          </span>
                          <time>
                            {formatHomePostDate(post.publishedAt)}
                          </time>
                        </div>

                        <h3>{post.title}</h3>

                        <p>
                          {post.shortDescription ||
                            'Xem thông tin chi tiết tại VNPT.'}
                        </p>

                        <Link to="/tin-tuc" className="home-news-read-more">
                          Đọc tiếp <span>→</span>
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* LIÊN HỆ */}
      <section className="contact-section">
        <div className="container contact-content">
          <div>
            <span className="section-label">BẮT ĐẦU KẾT NỐI</span>
            <h2>Bạn đang tìm kiếm giải pháp phù hợp?</h2>
            <p>
              Khám phá các dịch vụ và gói cước để tìm lựa chọn phù hợp
              với nhu cầu của bạn.
            </p>
          </div>

          <Link to="/dich-vu" className="contact-button">
            Xem dịch vụ ngay <span>→</span>
          </Link>
        </div>
      </section>
    </>
  )
}

export default HomePage
