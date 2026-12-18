
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  formatPrice,
  getServiceBySlug,
  serviceIcons,
  type Service,
  type ServicePackage,
} from '../services/api'
import { createRegistration } from '../services/registrationApi'
import { createConsultation } from '../services/consultationApi'

function isValidVinaPhone(phone: string) {
  const normalized = phone.replace(/[\s().-]/g, '')
  const localNumber = normalized.startsWith('+84')
    ? `0${normalized.slice(3)}`
    : normalized

  return /^0(91|94|88|83|84|85|81|82)\d{7}$/.test(localNumber)
}

function PackageDetailPage() {
  const { slug, packageId } = useParams<{
    slug: string
    packageId: string
  }>()

  const [service, setService] = useState<Service | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Đăng ký trực tiếp
  const [phoneNumber, setPhoneNumber] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successCode, setSuccessCode] = useState('')

  // Yêu cầu tư vấn
  const [showConsultation, setShowConsultation] = useState(false)
  const [consultationName, setConsultationName] = useState('')
  const [consultationPhone, setConsultationPhone] = useState('')
  const [consultationSubmitting, setConsultationSubmitting] = useState(false)
  const [consultationError, setConsultationError] = useState('')
  const [consultationSuccess, setConsultationSuccess] = useState('')
// Thời hạn đăng ký gói cước
const [selectedDurationMonths, setSelectedDurationMonths] =
  useState<number | null>(null)
  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!slug) {
        setError('Không tìm thấy dịch vụ.')
        setLoading(false)
        return
      }

      try {
        const result = await getServiceBySlug(slug)
        if (!cancelled) setService(result)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải thông tin gói cước.',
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

  const selectedPackage = useMemo<ServicePackage | null>(() => {
    if (!service || !packageId) return null
    const id = Number(packageId)
    if (!Number.isInteger(id) || id <= 0) return null

    return service.packages.find(
      (item) => item.servicePackageId === id,
    ) ?? null
  }, [service, packageId])
  useEffect(() => {
    if (!selectedPackage) {
      setSelectedDurationMonths(null)
      return
    }

    const options = selectedPackage.durationOptions ?? []

    if (options.length === 0) {
      setSelectedDurationMonths(null)
      return
    }

    const defaultOption = options.find(
      (option) => option.durationMonths === 1,
    )

    setSelectedDurationMonths(
      defaultOption
        ? 1
        : Math.min(...options.map((option) => option.durationMonths)),
    )
  }, [selectedPackage])
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setSuccessCode('')

    if (!service || !selectedPackage) return

    if (!isValidVinaPhone(phoneNumber)) {
      setFormError('Vui lòng nhập số điện thoại VinaPhone hợp lệ.')
      return
    }

    if (!acceptedTerms) {
      setFormError('Vui lòng đồng ý với điều khoản xử lý thông tin.')
      return
    }

    setSubmitting(true)

    try {
      const result = await createRegistration({
        phoneNumber: phoneNumber.trim(),
        serviceId: service.serviceId,
        servicePackageId: selectedPackage.servicePackageId,
durationMonths: selectedDurationMonths,
      })

      setSuccessCode(
        result.requestCode || String(result.registrationRequestId),
      )
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu. Vui lòng thử lại.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConsultationSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    setConsultationError('')
    setConsultationSuccess('')

    if (!service || !selectedPackage) return

    if (consultationName.trim().length < 2) {
      setConsultationError('Vui lòng nhập họ tên hợp lệ.')
      return
    }

    if (!isValidVinaPhone(consultationPhone)) {
      setConsultationError('Vui lòng nhập số điện thoại VinaPhone hợp lệ.')
      return
    }

    setConsultationSubmitting(true)

    try {
      const result = await createConsultation({
        fullName: consultationName.trim(),
        phoneNumber: consultationPhone.trim(),
        serviceId: service.serviceId,
        servicePackageId: selectedPackage.servicePackageId,
durationMonths: selectedDurationMonths,
      })

     if (!result.success) {
  throw new Error(
    result.message || 'Không thể gửi yêu cầu tư vấn.',
  )
}

setConsultationSuccess(
  result.requestCode ||
    (result.consultationRequestId
      ? String(result.consultationRequestId)
      : 'Đã tiếp nhận'),
)
    } catch (err) {
      setConsultationError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu tư vấn. Vui lòng thử lại.',
      )
    } finally {
      setConsultationSubmitting(false)
    }
  }

  if (loading) {
    return (
      <section className="services-section">
        <div className="container message-box">
          <div className="loader" />
          <p>Đang tải thông tin gói cước...</p>
        </div>
      </section>
    )
  }

  if (error || !service || !selectedPackage) {
    return (
      <section className="services-section">
        <div className="container message-box error-message">
          <p>{error || 'Không tìm thấy gói cước này.'}</p>
          <Link to={slug ? `/dich-vu/${slug}` : '/dich-vu'}>
            Quay lại danh sách gói cước
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="services-section">
      <div className="container">
        <div className="back-link" style={{ marginBottom: 24 }}>
          <Link to={`/dich-vu/${service.slug}`}>
            ← Quay lại {service.serviceName}
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <article className="package-card" style={{ padding: 28 }}>
            {selectedPackage.thumbnailUrl && (
  <img
    className="package-detail-image"
    src={selectedPackage.thumbnailUrl}
    alt={selectedPackage.packageName}
    onError={(event) => {
      event.currentTarget.style.display = 'none'
    }}
  />
)}<span className="section-label">
              {serviceIcons[service.serviceCode] ?? '✨'}{' '}
              {service.serviceName}
            </span>

            <h2 style={{ marginTop: 14 }}>
              {selectedPackage.packageName}
            </h2>

            <p>
              {selectedPackage.description ||
                'Thông tin chi tiết của gói cước.'}
            </p>

           {selectedPackage.durationOptions?.length > 0 && (
  <div style={{ margin: '20px 0' }}>
    <label
      htmlFor="package-duration"
      style={{
        display: 'block',
        fontWeight: 600,
        marginBottom: 8,
      }}
    >
      Chọn thời hạn đăng ký
    </label>

    <select
      id="package-duration"
      value={selectedDurationMonths ?? ''}
      onChange={(event) =>
        setSelectedDurationMonths(Number(event.target.value))
      }
      style={{
        width: '100%',
        maxWidth: 260,
        padding: 12,
        border: '1px solid #d1d5db',
        borderRadius: 8,
        fontSize: 15,
        background: '#fff',
      }}
    >
      {selectedPackage.durationOptions
        .slice()
        .sort((a, b) => a.durationMonths - b.durationMonths)
        .map((option) => (
          <option
            key={option.durationMonths}
            value={option.durationMonths}
          >
            {option.durationMonths} tháng
          </option>
        ))}
    </select>
  </div>
)}

<div className="package-price" style={{ margin: '24px 0' }}>
  {formatPrice(
    selectedPackage.durationOptions?.find(
      (option) => option.durationMonths === selectedDurationMonths,
    )?.price ?? selectedPackage.price,
  )}
  <small>
    {' '}
    / {selectedDurationMonths
      ? `${selectedDurationMonths} tháng`
      : selectedPackage.billingCycle}
  </small>
</div>

            <div className="package-details">
              {selectedPackage.speedDescription && (
                <p>🌐 {selectedPackage.speedDescription}</p>
              )}

              {selectedPackage.contractDurationMonths != null && (
                <p>
                  📄 Thời hạn hợp đồng:{' '}
                  {selectedPackage.contractDurationMonths} tháng
                </p>
              )}

              <p>🏷️ Mã gói: {selectedPackage.packageCode}</p>
            </div>

            <p style={{ color: '#666', fontSize: 14, marginTop: 20 }}>
              Giá và chu kỳ được hiển thị theo thông tin gói cước do hệ
              thống quản lý cung cấp.
            </p>
          </article>

          <article className="package-card" style={{ padding: 28 }}>
            <span className="section-label">ĐĂNG KÝ DỊCH VỤ</span>
            <h2 style={{ marginTop: 12 }}>Đăng ký gói cước</h2>
            <p>
              Nhập số điện thoại VinaPhone để gửi yêu cầu. Nhân viên VNPT
              sẽ liên hệ xác nhận thông tin.
            </p>

            {successCode ? (
              <div
                role="status"
                style={{
                  marginTop: 24,
                  padding: 20,
                  borderRadius: 10,
                  background: '#ecfdf3',
                  color: '#067647',
                }}
              >
                <h3>✓ Gửi yêu cầu thành công</h3>
                <p>VNPT đã tiếp nhận yêu cầu đăng ký của bạn.</p>
                <p>
                  Mã yêu cầu: <strong>{successCode}</strong>
                </p>
                <button
                  type="button"
                  className="package-button"
                  onClick={() => {
                    setSuccessCode('')
                    setPhoneNumber('')
                    setAcceptedTerms(false)
                  }}
                >
                  Gửi yêu cầu khác
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ marginTop: 22 }}>
                <label
                  htmlFor="package-phone"
                  style={{
                    display: 'block',
                    fontWeight: 600,
                    marginBottom: 8,
                  }}
                >
                  Số điện thoại VinaPhone *
                </label>

                <input
                  id="package-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  maxLength={20}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: 13,
                    border: '1px solid #d1d5db',
                    borderRadius: 8,
                    fontSize: 16,
                  }}
                />

                <label
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start',
                    margin: '18px 0',
                    lineHeight: 1.6,
                    fontSize: 14,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(event) =>
                      setAcceptedTerms(event.target.checked)
                    }
                    style={{ marginTop: 4 }}
                  />
                  <span>
                    Tôi đồng ý để VNPT sử dụng số điện thoại nhằm tiếp nhận
                    và liên hệ xác nhận yêu cầu đăng ký dịch vụ.
                  </span>
                </label>

                {formError && (
                  <div
                    role="alert"
                    style={{
                      color: '#b42318',
                      background: '#fef3f2',
                      borderRadius: 8,
                      padding: 12,
                      marginBottom: 16,
                    }}
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  className="package-button"
                  disabled={submitting}
                  style={{ width: '100%' }}
                >
                  {submitting ? 'ĐANG GỬI...' : 'ĐĂNG KÝ NGAY →'}
                </button>
              </form>
            )}

            <div
              style={{
                borderTop: '1px solid #eee',
                marginTop: 26,
                paddingTop: 20,
              }}
            >
              <h3>Muốn được tư vấn trước khi đăng ký?</h3>
              <p style={{ fontSize: 14 }}>
                Để lại thông tin, nhân viên VNPT sẽ liên hệ tư vấn về dịch
                vụ và gói cước bạn đang quan tâm.
              </p>

              <button
                type="button"
                className="package-button"
                onClick={() => {
                  setShowConsultation(true)
                  setConsultationError('')
                  setConsultationSuccess('')
                }}
                style={{
                  width: '100%',
                  background: '#fff',
                  color: '#c90024',
                  border: '1px solid #c90024',
                  cursor: 'pointer',
                }}
              >
                NHẬN TƯ VẤN TỪ NHÂN VIÊN
              </button>
            </div>
          </article>
        </div>
      </div>

      {showConsultation && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowConsultation(false)
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            overflowY: 'auto',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="consultation-title"
            style={{
              width: '100%',
              maxWidth: 480,
              background: '#fff',
              borderRadius: 14,
              padding: 26,
              boxSizing: 'border-box',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            }}
          >
            <button
              type="button"
              aria-label="Đóng biểu mẫu"
              onClick={() => setShowConsultation(false)}
              style={{
                position: 'absolute',
                right: 16,
                top: 12,
                border: 0,
                background: 'transparent',
                fontSize: 26,
                cursor: 'pointer',
                color: '#666',
              }}
            >
              ×
            </button>

            {consultationSuccess ? (
              <div role="status" style={{ textAlign: 'center', padding: 12 }}>
                <div style={{ fontSize: 42, color: '#079455' }}>✓</div>
                <h2 id="consultation-title">Đã gửi yêu cầu tư vấn!</h2>
                <p>
                  Nhân viên VNPT sẽ liên hệ với bạn trong thời gian sớm
                  nhất.
                </p>
               {consultationSuccess && consultationSuccess !== 'Đã tiếp nhận' && (
  <p>
    Mã yêu cầu: <strong>{consultationSuccess}</strong>
  </p>
)}
                <button
                  type="button"
                  className="package-button"
                  onClick={() => {
                    setShowConsultation(false)
                    setConsultationName('')
                    setConsultationPhone('')
                    setConsultationSuccess('')
                  }}
                  style={{ width: '100%', marginTop: 12 }}
                >
                  ĐÓNG
                </button>
              </div>
            ) : (
              <>
                <span className="section-label">HỖ TRỢ KHÁCH HÀNG</span>
                <h2 id="consultation-title" style={{ marginTop: 12 }}>
                  Nhận tư vấn từ nhân viên
                </h2>
                <p style={{ color: '#555', fontSize: 14 }}>
                  Vui lòng để lại thông tin. Nhân viên VNPT sẽ chủ động
                  liên hệ với bạn.
                </p>

                <div
                  style={{
                    background: '#fff5f5',
                    border: '1px solid #f5d5d9',
                    borderRadius: 10,
                    padding: 14,
                    margin: '18px 0',
                  }}
                >
                  <div style={{ fontSize: 13, color: '#777' }}>
                    DỊCH VỤ QUAN TÂM
                  </div>
                  <strong>{service.serviceName}</strong>
                  <div style={{ marginTop: 8, fontSize: 13, color: '#777' }}>
                    GÓI CƯỚC
                  </div>
                  <strong>{selectedPackage.packageName}</strong>
                  {selectedDurationMonths && (
  <div style={{ marginTop: 8, fontSize: 14 }}>
    Thời hạn đăng ký: <strong>{selectedDurationMonths} tháng</strong>
  </div>
)}
                </div>

                <form onSubmit={handleConsultationSubmit}>
                  <label
                    htmlFor="consultation-name"
                    style={{
                      display: 'block',
                      fontWeight: 600,
                      marginBottom: 7,
                    }}
                  >
                    Họ và tên *
                  </label>
                  <input
                    id="consultation-name"
                    type="text"
                    value={consultationName}
                    onChange={(event) =>
                      setConsultationName(event.target.value)
                    }
                    placeholder="Nhập họ và tên"
                    maxLength={150}
                    autoComplete="name"
                    required
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: 12,
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 15,
                      marginBottom: 16,
                    }}
                  />

                  <label
                    htmlFor="consultation-phone"
                    style={{
                      display: 'block',
                      fontWeight: 600,
                      marginBottom: 7,
                    }}
                  >
                    Số điện thoại VinaPhone *
                  </label>
                  <input
                    id="consultation-phone"
                    type="tel"
                    value={consultationPhone}
                    onChange={(event) =>
                      setConsultationPhone(event.target.value)
                    }
                    placeholder="Ví dụ: 0912345678"
                    maxLength={20}
                    autoComplete="tel"
                    required
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: 12,
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 15,
                      marginBottom: 16,
                    }}
                  />

                  {consultationError && (
                    <div
                      role="alert"
                      style={{
                        color: '#b42318',
                        background: '#fef3f2',
                        borderRadius: 8,
                        padding: 12,
                        marginBottom: 16,
                        fontSize: 14,
                      }}
                    >
                      {consultationError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="package-button"
                    disabled={consultationSubmitting}
                    style={{ width: '100%' }}
                  >
                    {consultationSubmitting
                      ? 'ĐANG GỬI YÊU CẦU...'
                      : 'GỬI YÊU CẦU TƯ VẤN →'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default PackageDetailPage
