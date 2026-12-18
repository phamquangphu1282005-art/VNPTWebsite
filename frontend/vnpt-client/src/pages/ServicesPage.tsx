
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getServices,
  serviceIcons,
  type Service,
} from '../services/api'

function ServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getServices()
        setServices(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách dịch vụ.',
        )
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <section className="services-section">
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
                {service.thumbnailUrl && (
  <img className="service-card-image" src={service.thumbnailUrl} alt={service.serviceName} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none' }} />
)}
<div className="service-card-top">
                  <div className="service-icon">
                    {serviceIcons[service.serviceCode] ?? '✨'}
                  </div>
                  <span className="service-arrow">↗</span>
                </div>

                <h3>{service.serviceName}</h3>

                <p className="service-card-description">
  {service.shortDescription ??
    service.description ??
    'Khám phá dịch vụ của chúng tôi.'}
</p>
                <div className="service-card-footer">
                  <span>{service.packages.length} gói cước</span>

                  <Link to={`/dich-vu/${service.slug}`}>
                    Khám phá <span>→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default ServicesPage
