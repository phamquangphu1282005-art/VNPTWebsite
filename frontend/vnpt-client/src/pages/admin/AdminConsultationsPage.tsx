
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  getConsultations,
  getConsultationDetail,
  markConsultationContacted,
  declineConsultation,
  registerFromConsultation,
  type ConsultationItem,
  type ConsultationListResponse,
} from '../../services/consultationAdminApi'
import {
  getServices,
  formatPrice,
  type Service,
} from '../../services/api'

const STATUS_LABELS: Record<string, string> = {
  New: 'Chờ xử lý',
  Contacted: 'Đã liên hệ',
  Registered: 'Đã đăng ký',
  Declined: 'Từ chối',
}

function formatDate(value: string | null) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('vi-VN')
}

function AdminConsultationsPage() {
  const { token } = useAuth()

  const [data, setData] = useState<ConsultationListResponse | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')

  const [keyword, setKeyword] = useState('')
  const [searchText, setSearchText] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [selected, setSelected] = useState<ConsultationItem | null>(null)
  const [selectedPackageId, setSelectedPackageId] =
    useState<number | null>(null)
  const [selectedDurationMonths, setSelectedDurationMonths] =
    useState<number | null>(null)

  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  // Tải danh sách yêu cầu tư vấn.
  const loadData = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const result = await getConsultations(token, {
        keyword,
        status,
        page,
      })

      setData(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách tư vấn.',
      )
    } finally {
      setLoading(false)
    }
  }, [token, keyword, status, page])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Tải dịch vụ, gói cước và thời hạn đang hoạt động.
  useEffect(() => {
    let cancelled = false

    async function loadServices() {
      setServicesLoading(true)
      setServicesError('')

      try {
        const result = await getServices()

        if (!cancelled) {
          setServices(result)
        }
      } catch (err) {
        if (!cancelled) {
          setServicesError(
            err instanceof Error
              ? err.message
              : 'Không thể tải cấu hình gói dịch vụ.',
          )
        }
      } finally {
        if (!cancelled) {
          setServicesLoading(false)
        }
      }
    }

    void loadServices()

    return () => {
      cancelled = true
    }
  }, [])

  // Dịch vụ của yêu cầu đang mở.
  const selectedService = selected?.serviceId
    ? services.find(
        (item) => item.serviceId === selected.serviceId,
      ) ?? null
    : null

  // Các gói thuộc dịch vụ đang chọn.
  const availablePackages = selectedService?.packages ?? []

  // Gói nhân viên đang chọn.
  const selectedPackage =
    selectedPackageId !== null
      ? availablePackages.find(
          (item) => item.servicePackageId === selectedPackageId,
        ) ?? null
      : null

  // Các thời hạn được phép của gói đang chọn.
  const durationOptions = selectedPackage?.durationOptions ?? []

  const selectedDuration = durationOptions.find(
    (option) => option.durationMonths === selectedDurationMonths,
  )

  // Khởi tạo lựa chọn cuối cùng, nếu chưa có thì dùng lựa chọn ban đầu.
  function applyConsultationSelection(detail: ConsultationItem) {
    setSelected(detail)
    setSelectedPackageId(
      detail.finalServicePackageId ??
        detail.servicePackageId ??
        null,
    )
    setSelectedDurationMonths(
      detail.finalDurationMonths ??
        detail.durationMonths ??
        null,
    )
  }

  // Mở chi tiết yêu cầu.
  async function handleOpenDetail(item: ConsultationItem) {
    if (!token) return

    applyConsultationSelection(item)
    setDetailLoading(true)
    setDetailError('')

    try {
      const detail = await getConsultationDetail(
        token,
        item.consultationRequestId,
      )

      applyConsultationSelection(detail)
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : 'Không thể tải chi tiết yêu cầu tư vấn.',
      )
    } finally {
      setDetailLoading(false)
    }
  }

  async function refreshSelectedDetail(id: number) {
    if (!token) return

    try {
      const detail = await getConsultationDetail(token, id)
      applyConsultationSelection(detail)
    } catch {
      // Danh sách vẫn được cập nhật nếu không tải lại được chi tiết.
    }
  }

  // Đánh dấu đã liên hệ khách hàng.
  async function handleContact(item: ConsultationItem) {
    if (!token) return

    setBusyId(item.consultationRequestId)
    setError('')
    setMessage('')

    try {
      await markConsultationContacted(
        token,
        item.consultationRequestId,
      )

      setMessage(`Đã cập nhật ${item.requestCode} thành Đã liên hệ.`)

      await loadData()

      if (selected?.consultationRequestId === item.consultationRequestId) {
        await refreshSelectedDetail(item.consultationRequestId)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể cập nhật.',
      )
    } finally {
      setBusyId(null)
    }
  }

  // Nhân viên chọn gói và thời hạn cuối cùng sau khi thống nhất với khách.
  async function handleRegister(item: ConsultationItem) {
    if (!token) return

    if (!item.serviceId) {
      setDetailError('Yêu cầu tư vấn chưa có thông tin dịch vụ.')
      return
    }

    if (servicesLoading) {
      setDetailError(
        'Đang tải danh sách dịch vụ và gói cước. Vui lòng chờ.',
      )
      return
    }

    if (servicesError) {
      setDetailError(servicesError)
      return
    }

    if (!selectedService) {
      setDetailError(
        'Không tìm thấy dịch vụ hoặc dịch vụ đã ngừng hoạt động.',
      )
      return
    }

    // Nếu dịch vụ có gói thì nhân viên phải chọn gói.
    if (availablePackages.length > 0 && selectedPackageId === null) {
      setDetailError('Vui lòng chọn gói cước để đăng ký.')
      return
    }

    // Kiểm tra gói đang chọn còn hợp lệ.
    if (selectedPackageId !== null) {
      if (!selectedPackage) {
        setDetailError(
          'Gói cước không tồn tại hoặc đã ngừng hoạt động. Vui lòng kiểm tra lại.',
        )
        return
      }

      if (durationOptions.length === 0) {
        setDetailError(
          'Gói cước chưa có thời hạn đăng ký đang hoạt động. Vui lòng kiểm tra cấu hình gói.',
        )
        return
      }

      if (selectedDurationMonths === null || !selectedDuration) {
        setDetailError('Vui lòng chọn thời hạn đăng ký hợp lệ.')
        return
      }
    }

    const packageName =
      selectedPackage?.packageName ?? 'Không chọn gói'

    const durationText = selectedDuration
      ? `${selectedDuration.durationMonths} tháng`
      : 'Không áp dụng thời hạn gói'

    const priceText = selectedDuration
      ? `\nGiá đăng ký: ${formatPrice(selectedDuration.price)}`
      : ''

    const confirmed = window.confirm(
      `Xác nhận đăng ký dịch vụ cho khách ${item.fullName} (${item.phoneNumber})?` +
        `\nDịch vụ: ${selectedService.serviceName}` +
        `\nGói cước cuối cùng: ${packageName}` +
        `\nThời hạn cuối cùng: ${durationText}` +
        priceText,
    )

    if (!confirmed) return

    setBusyId(item.consultationRequestId)
    setError('')
    setMessage('')
    setDetailError('')

    try {
      const result = await registerFromConsultation(
        token,
        item.consultationRequestId,
        selectedPackageId,
        selectedDurationMonths,
      )

      setMessage(
        `Đã tạo đăng ký thành công. Mã đăng ký: ${
          result.registrationCode || result.registrationRequestId
        }.`,
      )

      setSelected(null)
      setSelectedPackageId(null)
      setSelectedDurationMonths(null)

      await loadData()
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : 'Không thể tạo đăng ký.',
      )
    } finally {
      setBusyId(null)
    }
  }

  // Ghi nhận khách từ chối đăng ký.
  async function handleDecline(item: ConsultationItem) {
    if (!token) return

    const note = window.prompt(
      'Ghi chú kết quả tư vấn (có thể để trống):',
      'Khách hàng từ chối đăng ký dịch vụ.',
    )

    if (note === null) return

    setBusyId(item.consultationRequestId)
    setError('')
    setMessage('')

    try {
      await declineConsultation(
        token,
        item.consultationRequestId,
        note,
      )

      setMessage(`Đã ghi nhận khách từ chối: ${item.requestCode}.`)

      setSelected(null)
      setSelectedPackageId(null)
      setSelectedDurationMonths(null)

      await loadData()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể cập nhật.',
      )
    } finally {
      setBusyId(null)
    }
  }

  function closeDetail() {
    setSelected(null)
    setSelectedPackageId(null)
    setSelectedDurationMonths(null)
    setDetailError('')
    setDetailLoading(false)
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setKeyword(searchText.trim())
  }

  return (
    <section className="admin-registrations">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">CHĂM SÓC KHÁCH HÀNG</span>
          <h1>Quản lý yêu cầu tư vấn</h1>
          <p>
            Tiếp nhận yêu cầu, liên hệ khách hàng và tạo đăng ký dịch vụ.
          </p>
        </div>

        <button
          className="registration-refresh-button"
          onClick={() => void loadData()}
          disabled={loading}
        >
          ↻ Làm mới
        </button>
      </div>

      <div className="registration-summary">
        <div className="registration-summary-card">
          <span>Tổng yêu cầu</span>
          <strong>{data?.totalCount ?? '—'}</strong>
        </div>

        <div className="registration-summary-card">
          <span>Đang hiển thị</span>
          <strong>{data?.items.length ?? '—'}</strong>
        </div>

        <div className="registration-summary-card">
          <span>Trang hiện tại</span>
          <strong>
            {data
              ? `${data.page}/${Math.max(data.totalPages, 1)}`
              : '—'}
          </strong>
        </div>
      </div>

      <div className="registration-list-panel">
        <div className="registration-toolbar">
          <form className="registration-search" onSubmit={handleSearch}>
            <span>⌕</span>

            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Tìm mã yêu cầu, tên hoặc số điện thoại..."
            />

            <button type="submit">Tìm kiếm</button>
          </form>

          <select
            className="registration-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            aria-label="Lọc trạng thái"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="New">Chờ xử lý</option>
            <option value="Contacted">Đã liên hệ</option>
            <option value="Registered">Đã đăng ký</option>
            <option value="Declined">Từ chối</option>
          </select>
        </div>

        {message && (
          <div className="registration-success">{message}</div>
        )}

        {error && (
          <div className="registration-error">
            <span>{error}</span>
            <button onClick={() => void loadData()}>Thử lại</button>
          </div>
        )}

        {loading ? (
          <div className="admin-loading">
            Đang tải yêu cầu tư vấn...
          </div>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table registration-table">
                <thead>
                  <tr>
                    <th>MÃ YÊU CẦU</th>
                    <th>KHÁCH HÀNG</th>
                    <th>DỊCH VỤ</th>
                    <th>GÓI BAN ĐẦU</th>
                    <th>THỜI HẠN</th>
                    <th>NGÀY GỬI</th>
                    <th>TRẠNG THÁI</th>
                    <th>THAO TÁC</th>
                  </tr>
                </thead>

                <tbody>
                  {data?.items.map((item) => {
                    const isBusy =
                      busyId === item.consultationRequestId

                    const isOpen =
                      item.status === 'New' ||
                      item.status === 'Contacted'

                    return (
                      <tr key={item.consultationRequestId}>
                        <td>
                          <strong className="admin-request-code">
                            {item.requestCode}
                          </strong>
                        </td>

                        <td>
                          <strong className="registration-customer-name">
                            {item.fullName}
                          </strong>

                          <a
                            href={`tel:${item.phoneNumber}`}
                            className="registration-phone"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              color: '#c90024',
                              textDecoration: 'none',
                              fontWeight: 600,
                              marginTop: 5,
                            }}
                          >
                            ☎ {item.phoneNumber} · Gọi khách
                          </a>
                        </td>

                        <td>{item.serviceName || '—'}</td>
                        <td>{item.packageName || 'Chưa chọn gói'}</td>
                        <td>
                          {item.durationMonths
                            ? `${item.durationMonths} tháng`
                            : '—'}
                        </td>
                        <td>{formatDate(item.submittedAt)}</td>

                        <td>
                          <span
                            className={`registration-status ${item.status.toLowerCase()}`}
                          >
                            {STATUS_LABELS[item.status] || item.status}
                          </span>
                        </td>

                        <td>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 6,
                              minWidth: 130,
                            }}
                          >
                            <button
                              className="registration-detail-button"
                              onClick={() => void handleOpenDetail(item)}
                            >
                              Chi tiết
                            </button>

                            {isOpen && (
                              <>
                                {item.status === 'New' && (
                                  <button
                                    className="registration-detail-button"
                                    disabled={isBusy}
                                    onClick={() => void handleContact(item)}
                                  >
                                    Đã liên hệ
                                  </button>
                                )}

                                <button
                                  className="registration-primary-button"
                                  disabled={isBusy}
                                  onClick={() => void handleOpenDetail(item)}
                                >
                                  Đăng ký cho khách
                                </button>

                                <button
                                  className="registration-detail-button"
                                  disabled={isBusy}
                                  onClick={() => void handleDecline(item)}
                                >
                                  Từ chối
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {(!data || data.items.length === 0) && (
                    <tr>
                      <td colSpan={8} className="admin-empty">
                        Chưa có yêu cầu tư vấn phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="registration-pagination">
              <span>
                Tổng cộng <strong>{data?.totalCount ?? 0}</strong> yêu cầu
              </span>

              <div>
                <button
                  disabled={!data || page <= 1}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                >
                  ← Trước
                </button>

                <span>
                  Trang {data?.page ?? 1} /{' '}
                  {Math.max(data?.totalPages ?? 1, 1)}
                </span>

                <button
                  disabled={!data || page >= data.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Sau →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selected && (
        <div
          className="registration-modal-backdrop"
          onMouseDown={closeDetail}
        >
          <section
            className="registration-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="registration-modal-header">
              <div>
                <span className="admin-eyebrow">
                  CHI TIẾT YÊU CẦU TƯ VẤN
                </span>

                <h2>{selected.requestCode}</h2>

                <span>
                  {STATUS_LABELS[selected.status] || selected.status}
                </span>
              </div>

              <button
                className="registration-close"
                onClick={closeDetail}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div className="registration-modal-body">
              {detailLoading && (
                <div className="admin-loading">
                  Đang tải thông tin chi tiết...
                </div>
              )}

              {detailError && (
                <div className="registration-error">
                  <span>{detailError}</span>

                  <button
                    onClick={() => void handleOpenDetail(selected)}
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {!detailLoading && !detailError && (
                <>
                  <div className="registration-detail-card">
                    <h3>Thông tin khách hàng</h3>

                    <div className="registration-detail-row">
                      <span>Họ và tên</span>
                      <strong>{selected.fullName}</strong>
                    </div>

                    <div className="registration-detail-row">
                      <span>Số điện thoại</span>
                      <a
                        href={`tel:${selected.phoneNumber}`}
                        style={{
                          color: '#c90024',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        ☎ {selected.phoneNumber} · Gọi khách
                      </a>
                    </div>
                  </div>

                  <div className="registration-detail-card">
                    <h3>Dịch vụ quan tâm — lựa chọn ban đầu</h3>

                    <div className="registration-detail-row">
                      <span>Dịch vụ</span>
                      <strong>{selected.serviceName || '—'}</strong>
                    </div>

                    <div className="registration-detail-row">
                      <span>Gói cước khách đã chọn</span>
                      <strong>
                        {selected.packageName || 'Chưa chọn gói'}
                      </strong>
                    </div>

                    <div className="registration-detail-row">
                      <span>Thời hạn khách đã chọn</span>
                      <strong>
                        {selected.durationMonths
                          ? `${selected.durationMonths} tháng`
                          : 'Không chọn thời hạn'}
                      </strong>
                    </div>
                  </div>

                  {selected.status === 'Registered' && (
                    <div className="registration-detail-card">
                      <h3>Kết quả thống nhất với khách hàng</h3>

                      <div className="registration-detail-row">
                        <span>Gói cước cuối cùng</span>
                        <strong>
                          {selected.finalPackageName || 'Không chọn gói'}
                        </strong>
                      </div>

                      <div className="registration-detail-row">
                        <span>Thời hạn cuối cùng</span>
                        <strong>
                          {selected.finalDurationMonths
                            ? `${selected.finalDurationMonths} tháng`
                            : 'Không áp dụng'}
                        </strong>
                      </div>

                      <div className="registration-detail-row">
                        <span>Nhân viên thống nhất</span>
                        <strong>{selected.agreedByName || '—'}</strong>
                      </div>

                      <div className="registration-detail-row">
                        <span>Thời gian thống nhất</span>
                        <strong>{formatDate(selected.agreedAt)}</strong>
                      </div>
                    </div>
                  )}

                  <div className="registration-detail-card">
                    <h3>Thông tin tiếp nhận</h3>

                    <div className="registration-detail-row">
                      <span>Thời gian gửi</span>
                      <strong>{formatDate(selected.submittedAt)}</strong>
                    </div>

                    <div className="registration-detail-row">
                      <span>Cập nhật gần nhất</span>
                      <strong>{formatDate(selected.updatedAt)}</strong>
                    </div>

                    <div className="registration-detail-row">
                      <span>Ghi chú</span>
                      <strong>{selected.adminNote || '—'}</strong>
                    </div>
                  </div>

                  {(selected.status === 'New' ||
                    selected.status === 'Contacted') && (
                    <>
                      <div className="registration-detail-card">
                        <h3>Chọn gói cước đăng ký</h3>

                        {servicesLoading ? (
                          <p className="admin-loading">
                            Đang tải danh sách gói cước...
                          </p>
                        ) : servicesError ? (
                          <div className="registration-error">
                            {servicesError}
                          </div>
                        ) : !selectedService ? (
                          <div className="registration-error">
                            Không tìm thấy dịch vụ hoặc dịch vụ đã ngừng hoạt động.
                          </div>
                        ) : availablePackages.length > 0 ? (
                          <>
                            <p>
                              Gói ban đầu của khách:{' '}
                              {selected.packageName || 'Chưa chọn gói'}.
                              Nhân viên có thể chọn gói khác sau khi thống
                              nhất với khách hàng.
                            </p>

                            <label
                              htmlFor="consultation-package"
                              style={{
                                display: 'block',
                                fontWeight: 600,
                                marginBottom: 8,
                              }}
                            >
                              Gói cước đăng ký cuối cùng
                            </label>

                            <select
                              id="consultation-package"
                              className="registration-filter"
                              value={selectedPackageId?.toString() ?? ''}
                              onChange={(event) => {
                                const value = event.target.value

                                setSelectedPackageId(
                                  value ? Number(value) : null,
                                )
                                setSelectedDurationMonths(null)
                                setDetailError('')
                              }}
                              style={{
                                width: '100%',
                                minHeight: 44,
                              }}
                            >
                              <option value="">
                                -- Chọn gói cước --
                              </option>

                              {availablePackages.map((item) => (
                                <option
                                  key={item.servicePackageId}
                                  value={item.servicePackageId}
                                >
                                  {item.packageName}
                                </option>
                              ))}
                            </select>
                          </>
                        ) : (
                          <p>
                            Dịch vụ này chưa có gói cước. Có thể tạo đăng ký
                            theo dịch vụ mà không chọn gói.
                          </p>
                        )}
                      </div>

                      {selectedPackageId !== null && (
                        <div className="registration-detail-card">
                          <h3>Thời hạn và giá đăng ký</h3>

                          {!selectedPackage ? (
                            <div className="registration-error">
                              Không tìm thấy gói cước đã chọn.
                            </div>
                          ) : durationOptions.length === 0 ? (
                            <div className="registration-error">
                              Gói cước chưa có thời hạn đăng ký đang hoạt động.
                            </div>
                          ) : (
                            <>
                              <p>
                                Thời hạn ban đầu khách chọn:{' '}
                                {selected.durationMonths
                                  ? `${selected.durationMonths} tháng`
                                  : 'Chưa chọn'}.
                                Nhân viên chọn thời hạn cuối cùng theo thỏa
                                thuận với khách.
                              </p>

                              <label
                                htmlFor="consultation-duration"
                                style={{
                                  display: 'block',
                                  fontWeight: 600,
                                  marginBottom: 8,
                                }}
                              >
                                Thời hạn đăng ký cuối cùng
                              </label>

                              <select
                                id="consultation-duration"
                                className="registration-filter"
                                value={
                                  selectedDurationMonths?.toString() ?? ''
                                }
                                onChange={(event) => {
                                  const value = event.target.value

                                  setSelectedDurationMonths(
                                    value ? Number(value) : null,
                                  )
                                  setDetailError('')
                                }}
                                style={{
                                  width: '100%',
                                  minHeight: 44,
                                }}
                              >
                                <option value="">
                                  -- Chọn thời hạn đăng ký --
                                </option>

                                {durationOptions.map((option) => (
                                  <option
                                    key={option.durationMonths}
                                    value={option.durationMonths}
                                  >
                                    {option.durationMonths} tháng —{' '}
                                    {formatPrice(option.price)}
                                  </option>
                                ))}
                              </select>

                              {selectedDuration && (
                                <div
                                  className="registration-price-summary"
                                  style={{ marginTop: 14 }}
                                >
                                  <span>Gói cước cuối cùng</span>
                                  <strong>
                                    {selectedPackage.packageName}
                                  </strong>

                                  <span>Thời hạn cuối cùng</span>
                                  <strong>
                                    {selectedDuration.durationMonths} tháng
                                  </strong>

                                  <span>Giá đăng ký</span>
                                  <strong className="registration-total-price">
                                    {formatPrice(selectedDuration.price)}
                                  </strong>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}

                      <div className="registration-detail-card">
                        <h3>Xử lý yêu cầu</h3>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 10,
                          }}
                        >
                          {selected.status === 'New' && (
                            <button
                              className="registration-detail-button"
                              disabled={
                                busyId === selected.consultationRequestId
                              }
                              onClick={() => void handleContact(selected)}
                            >
                              Đánh dấu đã liên hệ
                            </button>
                          )}

                          <button
                            className="registration-primary-button"
                            disabled={
                              busyId === selected.consultationRequestId ||
                              detailLoading ||
                              servicesLoading ||
                              !!servicesError ||
                              !selectedService ||
                              (availablePackages.length > 0 &&
                                selectedPackageId === null) ||
                              (selectedPackageId !== null &&
                                (!selectedPackage ||
                                  durationOptions.length === 0 ||
                                  !selectedDuration))
                            }
                            onClick={() => void handleRegister(selected)}
                          >
                            {busyId === selected.consultationRequestId
                              ? 'Đang đăng ký...'
                              : 'Xác nhận đăng ký dịch vụ'}
                          </button>

                          <button
                            className="registration-detail-button"
                            disabled={
                              busyId === selected.consultationRequestId
                            }
                            onClick={() => void handleDecline(selected)}
                          >
                            Khách từ chối
                          </button>
                        </div>

                        {availablePackages.length > 0 &&
                          selectedPackageId === null && (
                            <p
                              style={{
                                color: '#a15c00',
                                marginTop: 10,
                                fontSize: 13,
                              }}
                            >
                              Vui lòng chọn gói cước trước khi xác nhận.
                            </p>
                          )}

                        {selectedPackageId !== null &&
                          !selectedDuration && (
                            <p
                              style={{
                                color: '#a15c00',
                                marginTop: 10,
                                fontSize: 13,
                              }}
                            >
                              Vui lòng chọn thời hạn đăng ký trước khi xác
                              nhận.
                            </p>
                          )}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default AdminConsultationsPage
