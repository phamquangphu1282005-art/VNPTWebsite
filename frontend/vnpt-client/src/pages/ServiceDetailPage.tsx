
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  formatPrice,
  getServiceBySlug,
  serviceIcons,
  type Service,
} from '../services/api'

function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const [service, setService] = useState<Service | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!slug) {
        setError('Không tìm thấy dịch vụ.')
        setLoading(false)
        return
      }

      try {
        const data = await getServiceBySlug(slug)
        if (!cancelled) setService(data)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải thông tin dịch vụ.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [slug])

  if (loading) {
    return (
      <section className="services-section">
        <div className="container message-box">
          <div className="loader" />
          <p>Đang tải thông tin dịch vụ...</p>
        </div>
      </section>
    )
  }

  if (error || !service) {
    return (
      <section className="services-section">
        <div className="container message-box error-message">
          <p>{error || 'Không tìm thấy dịch vụ.'}</p>
          <Link to="/dich-vu">Quay lại danh sách dịch vụ</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="services-section">
      <div className="container">
        {service.thumbnailUrl && (
  <img className="service-detail-image" src={service.thumbnailUrl} alt={service.serviceName} onError={(event) => { event.currentTarget.style.display = 'none' }} />
)}
<div className="section-heading">
          <div>
            <span className="section-label">CHI TIẾT DỊCH VỤ</span>
            <h2>
              {serviceIcons[service.serviceCode] ?? '✨'}{' '}
              {service.serviceName}
            </h2>
            <p>
              {service.description ??
                service.shortDescription ??
                'Thông tin chi tiết về dịch vụ.'}
            </p>
          </div>
        </div>

        <div className="package-groups">
          <div className="section-heading">
            <div>
              <span className="section-label">CÁC GÓI CƯỚC</span>
              <h2>Lựa chọn gói phù hợp</h2>
            </div>
          </div>

          {service.packages.length === 0 ? (
            <div className="message-box">
              Dịch vụ hiện chưa có gói cước.
            </div>
          ) : (
            <div className="packages-grid">
              {service.packages.map((item) => (
                <article
                  className="package-card"
                  key={item.servicePackageId}
                >
                  {item.thumbnailUrl && (
                    <img className="package-card-image" src={item.thumbnailUrl} alt={item.packageName} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none' }} />
                  )}

                  <div className="package-card-content">
                    <span className="section-label">
                      {item.packageCode}
                    </span>

                    <h3>{item.packageName}</h3>

                    <p>
                      {item.description ??
                        'Thông tin gói cước đang được cập nhật.'}
                    </p>

                    <div className="package-price">
                      {formatPrice(item.price)}
                      <small> / {item.billingCycle}</small>
                    </div>

                    <div className="package-details">
                      {item.speedDescription && (
                        <p>🌐 {item.speedDescription}</p>
                      )}

                      {item.contractDurationMonths != null && (
                        <p>
                          📄 Thời hạn hợp đồng:{' '}
                          {item.contractDurationMonths} tháng
                        </p>
                      )}
                    </div>

                    <Link
                      className="package-button"
                      to={`/dich-vu/${service.slug}/goi/${item.servicePackageId}`}
                      style={{
                        display: 'inline-flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        textDecoration: 'none',
                      }}
                    >
                      XEM CHI TIẾT →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="back-link">
          <Link to="/dich-vu">← Quay lại danh sách dịch vụ</Link>
        </div>
      </div>
    </section>
  )
}

export default ServiceDetailPage
