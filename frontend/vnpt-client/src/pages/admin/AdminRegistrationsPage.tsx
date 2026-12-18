
import { Fragment, useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  getAdminRegistrations,
  getAdminRegistrationDetail,
  updateAdminRegistrationStatus,
  type RegistrationItem,
  type RegistrationDetail,
  type RegistrationListResponse,
} from '../../services/registrationAdminApi'

const STATUS_LABELS: Record<string, string> = {
  Submitted: 'Mới gửi',
  Contacted: 'Chưa xử lý thành công',
  Consulting: 'Đang tư vấn',
  PendingDocuments: 'Chờ bổ sung hồ sơ',
  Approved: 'Đã duyệt',
  Rejected: 'Từ chối',
  Cancelled: 'Đã hủy',
  Completed: 'Đã xác nhận đăng ký',
}

const STATUS_CLASS: Record<string, string> = {
  Submitted: 'submitted',
  Contacted: 'contacted',
  Consulting: 'consulting',
  PendingDocuments: 'pending',
  Approved: 'approved',
  Rejected: 'rejected',
  Cancelled: 'cancelled',
  Completed: 'completed',
}

const FINAL_STATUSES = ['Completed', 'Rejected', 'Cancelled']

function formatDate(value: string | null | undefined) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('vi-VN').format(value) + ' đ'
}

function getVietnamDateKey(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function formatVietnamDay(dateKey: string) {
  if (!dateKey) return 'Không xác định ngày'

  const [year, month, day] = dateKey.split('-')

  return `${day}/${month}/${year}`
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`registration-status ${STATUS_CLASS[status] || ''}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

function RegistrationDetailModal({
  detail,
  onClose,
  readOnly = false,
}: {
  detail: RegistrationDetail
  onClose: () => void
  readOnly?: boolean
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { token } = useAuth()

  const isFinal = FINAL_STATUSES.includes(detail.status)

  async function handleUpdate(nextStatus: string) {
    if (!token || saving || isFinal) return

    const confirmed =
      nextStatus === 'Completed'
        ? window.confirm(
            'Xác nhận khách hàng đã đồng ý và đủ điều kiện thanh toán để đăng ký dịch vụ?',
          )
        : window.confirm(
            'Xác nhận yêu cầu này chưa xử lý thành công? Yêu cầu sẽ tiếp tục nằm trong danh sách cần liên hệ.',
          )

    if (!confirmed) return

    setSaving(true)
    setError('')

    try {
      const processNote =
        nextStatus === 'Completed'
          ? 'Khách hàng đồng ý và nhân viên xác nhận đăng ký thành công.'
          : 'Đã liên hệ khách hàng nhưng chưa xử lý đăng ký thành công. Tiếp tục theo dõi và liên hệ lại.'

      await updateAdminRegistrationStatus(
        token,
        detail.registrationRequestId,
        nextStatus,
        processNote,
      )

      window.alert(
        nextStatus === 'Completed'
          ? 'Đã xác nhận đăng ký thành công.'
          : 'Đã ghi nhận kết quả chưa xử lý thành công.',
      )

      onClose()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật kết quả xử lý.',
      )
    } finally {
      setSaving(false)
    }
  }

  const fullAddress = [
    detail.customer.address,
    detail.customer.ward,
    detail.customer.district,
    detail.customer.province,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div
      className="registration-modal-backdrop"
      onMouseDown={onClose}
    >
      <section
        className="registration-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="registration-modal-header">
          <div>
            <span className="admin-eyebrow">
              CHI TIẾT YÊU CẦU ĐĂNG KÝ
            </span>

            <h2>{detail.requestCode}</h2>

            <StatusBadge status={detail.status} />
          </div>

          <button
            type="button"
            className="registration-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ×
          </button>
        </div>

        <div className="registration-modal-body">
          <div className="registration-detail-grid">
            <div className="registration-detail-card">
              <h3>Thông tin khách hàng</h3>

              <div className="registration-detail-row">
                <span>Họ và tên</span>
                <strong>{detail.customer.fullName}</strong>
              </div>

              <div className="registration-detail-row">
                <span>Mã khách hàng</span>
                <strong>{detail.customer.customerCode}</strong>
              </div>

              <div className="registration-detail-row">
                <span>Số điện thoại</span>
                <strong>{detail.customer.phoneNumber}</strong>
              </div>

              <div className="registration-detail-row">
                <span>Email</span>
                <strong>{detail.customer.email || '—'}</strong>
              </div>

              <div className="registration-detail-row">
                <span>Địa chỉ khách hàng</span>
                <strong>{fullAddress || '—'}</strong>
              </div>
            </div>

            <div className="registration-detail-card">
              <h3>Thông tin dịch vụ</h3>

              <div className="registration-detail-row">
                <span>Dịch vụ</span>
                <strong>{detail.service.serviceName}</strong>
              </div>

              <div className="registration-detail-row">
                <span>Gói cước</span>
                <strong>
                  {detail.package?.packageName || 'Chưa chọn gói'}
                </strong>
              </div>
<div className="registration-detail-row">
  <span>Thời hạn đăng ký</span>
  <strong>
    {detail.durationMonths != null
      ? `${detail.durationMonths} tháng`
      : '—'}
  </strong>
</div>
             <div className="registration-detail-row">
  <span>Giá đã chốt khi đăng ký</span>
  <strong>
    {detail.package?.price != null
      ? formatPrice(detail.package.price)
      : 'Chưa có dữ liệu'}
  </strong>
</div>

              <div className="registration-detail-row">
                <span>Chu kỳ</span>
                <strong>
                  {detail.package?.billingCycle || '—'}
                </strong>
              </div>

              <div className="registration-detail-row">
                <span>Địa chỉ lắp đặt</span>
                <strong>
                  {detail.installationAddress || '—'}
                </strong>
              </div>
            </div>
          </div>

          <div className="registration-detail-card">
            <h3>Thông tin tiếp nhận</h3>

            <div className="registration-detail-row">
              <span>Ngày gửi yêu cầu</span>
              <strong>{formatDate(detail.submittedAt)}</strong>
            </div>

            <div className="registration-detail-row">
              <span>Cập nhật gần nhất</span>
              <strong>{formatDate(detail.updatedAt)}</strong>
            </div>

            <div className="registration-note-box">
              <span>Ghi chú của khách hàng</span>
              <p>
                {detail.customerNote ||
                  'Khách hàng không để lại ghi chú.'}
              </p>
            </div>
          </div>

          {!readOnly && !isFinal && (
            <div className="registration-detail-card registration-update-card">
              <h3>Kết quả xử lý đăng ký</h3>

              <p>
                Liên hệ khách hàng để xác nhận nhu cầu và kiểm tra
                điều kiện thanh toán trước khi đăng ký.
              </p>

              {error && (
                <div className="registration-inline-error">
                  {error}
                </div>
              )}

              <div className="registration-action-buttons">
                <button
                  type="button"
                  className="registration-secondary-button"
                  disabled={saving}
                  onClick={() => void handleUpdate('Contacted')}
                >
                  {saving ? 'Đang cập nhật...' : 'Chưa xử lý thành công'}
                </button>

                <button
                  type="button"
                  className="registration-primary-button"
                  disabled={saving}
                  onClick={() => void handleUpdate('Completed')}
                >
                  {saving ? 'Đang cập nhật...' : 'Xác nhận đăng ký'}
                </button>
              </div>
            </div>
          )}

          {isFinal && (
            <div className="registration-readonly-note">
              Yêu cầu này đã kết thúc xử lý.
            </div>
          )}

          {readOnly && (
            <div className="registration-readonly-note">
              Tài khoản hiện tại chỉ có quyền theo dõi thông tin đăng ký.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function AdminRegistrationsPage({
  readOnly = false,
}: {
  readOnly?: boolean
}) {
  const { token } = useAuth()

  const [data, setData] =
    useState<RegistrationListResponse | null>(null)

  const [keyword, setKeyword] = useState('')
  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selected, setSelected] =
    useState<RegistrationDetail | null>(null)

  const [detailLoading, setDetailLoading] = useState(false)

  // Tải danh sách đăng ký
  const loadData = useCallback(
    async (silent = false) => {
      if (!token) return

      if (!silent) {
        setLoading(true)
        setError('')
      }

      try {
        const result = await getAdminRegistrations(token, {
          keyword,
          status: '',
          page,
          pageSize: 10,
        })

        setData(result)
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải danh sách đăng ký.',
          )
        }
      } finally {
        if (!silent) {
          setLoading(false)
        }
      }
    },
    [token, keyword, page],
  )

  // Tự động làm mới sau mỗi 15 giây
  useEffect(() => {
    void loadData()

    const refreshTimer = window.setInterval(() => {
      void loadData(true)
    }, 15000)

    return () => window.clearInterval(refreshTimer)
  }, [loadData])

  // Mở chi tiết đăng ký
  async function openDetail(item: RegistrationItem) {
    if (!token) return

    setDetailLoading(true)
    setError('')

    try {
      const result = await getAdminRegistrationDetail(
        token,
        item.registrationRequestId,
      )

      setSelected(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải chi tiết đăng ký.',
      )
    } finally {
      setDetailLoading(false)
    }
  }

  // Tìm kiếm
  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setKeyword(searchText.trim())
  }

  // Dữ liệu trang hiện tại
  const registrationItems = data?.items ?? []

  // Ngày hiện tại tại Việt Nam
  const todayKey = getVietnamDateKey(
    new Date().toISOString(),
  )

  // Các yêu cầu đã kết thúc
  const completedItems = registrationItems
    .filter((item) => FINAL_STATUSES.includes(item.status))
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() -
        new Date(a.submittedAt).getTime(),
    )

  // Các yêu cầu chưa xử lý từ ngày trước
  const overdueItems = registrationItems.filter((item) => {
    const dateKey = getVietnamDateKey(item.submittedAt)

    return (
      !FINAL_STATUSES.includes(item.status) &&
      dateKey !== '' &&
      dateKey < todayKey
    )
  })

  // Chia yêu cầu tồn đọng theo từng ngày
  const overdueGroups = Object.entries(
    overdueItems.reduce<Record<string, RegistrationItem[]>>(
      (groups, item) => {
        const dateKey = getVietnamDateKey(item.submittedAt)

        if (!groups[dateKey]) {
          groups[dateKey] = []
        }

        groups[dateKey].push(item)

        return groups
      },
      {},
    ),
  ).sort(([dateA], [dateB]) =>
    dateA.localeCompare(dateB),
  )

  // Trong từng ngày, yêu cầu cũ hơn được ưu tiên trước
  overdueGroups.forEach(([, items]) => {
    items.sort(
      (a, b) =>
        new Date(a.submittedAt).getTime() -
        new Date(b.submittedAt).getTime(),
    )
  })

  // Yêu cầu cần xử lý hôm nay
  const todayItems = registrationItems
    .filter(
      (item) =>
        !FINAL_STATUSES.includes(item.status) &&
        getVietnamDateKey(item.submittedAt) === todayKey,
    )
    .sort(
      (a, b) =>
        new Date(a.submittedAt).getTime() -
        new Date(b.submittedAt).getTime(),
    )

  // Yêu cầu có ngày gửi trong tương lai
  const futureItems = registrationItems
    .filter(
      (item) =>
        !FINAL_STATUSES.includes(item.status) &&
        getVietnamDateKey(item.submittedAt) > todayKey,
    )
    .sort(
      (a, b) =>
        new Date(a.submittedAt).getTime() -
        new Date(b.submittedAt).getTime(),
    )

  // Render các dòng đăng ký
  function renderRegistrationRows(items: RegistrationItem[]) {
    return items.map((item) => (
      <tr key={item.registrationRequestId}>
        <td>
          <strong className="admin-request-code">
            {item.requestCode}
          </strong>
        </td>

        <td>
          <strong className="registration-customer-name">
            {item.customerName}
          </strong>

          <small className="registration-phone">
            {item.customerPhone}
          </small>
        </td>

        <td>{item.serviceName}</td>

        <td>{item.packageName || '—'}</td>

        <td>
          {item.packagePrice == null
            ? '—'
            : new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: 'VND',
                maximumFractionDigits: 0,
              }).format(item.packagePrice)}
        </td>

        <td>{formatDate(item.submittedAt)}</td>

        <td>
          <StatusBadge status={item.status} />
        </td>

        <td>
          <button
            type="button"
            className="registration-detail-button"
            onClick={() => void openDetail(item)}
          >
            Chi tiết →
          </button>
        </td>
      </tr>
    ))
  }

  return (
    <section className="admin-registrations">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">
            {readOnly
              ? 'GIÁM SÁT KINH DOANH'
              : 'QUẢN LÝ KHÁCH HÀNG'}
          </span>

          <h1>
            {readOnly
              ? 'Theo dõi đăng ký dịch vụ'
              : 'Tiếp nhận đăng ký'}
          </h1>

          <p>
            {readOnly
              ? 'Theo dõi danh sách yêu cầu đăng ký dịch vụ VNPT.'
              : 'Tiếp nhận và xác nhận các yêu cầu đăng ký dịch vụ từ khách hàng.'}
          </p>
        </div>

        <button
          type="button"
          className="registration-refresh-button"
          onClick={() => void loadData()}
        >
          ↻ Làm mới
        </button>
      </div>

      {/* Thống kê hoạt động trong ngày */}
      <div className="registration-summary">
        <div className="registration-summary-card">
          <span>Hồ sơ đã xử lý hôm nay</span>
          <strong>
            {data?.statistics?.processedToday ?? '—'}
          </strong>
        </div>

        <div className="registration-summary-card">
          <span>Đăng ký đã duyệt hôm nay</span>
          <strong>
            {data?.statistics?.approvedToday ?? '—'}
          </strong>
        </div>

        <div className="registration-summary-card">
          <span>Hồ sơ hoàn tất hôm nay</span>
          <strong>
            {data?.statistics?.completedToday ?? '—'}
          </strong>
        </div>

        <div className="registration-summary-card">
          <span>Tổng yêu cầu đăng ký</span>
          <strong>
            {data?.totalCount ?? '—'}
          </strong>
        </div>
      </div>

      <div className="registration-list-panel">
        {/* Thanh tìm kiếm */}
        <div className="registration-toolbar">
          <form
            className="registration-search"
            onSubmit={handleSearch}
          >
            <span>⌕</span>

            <input
              value={searchText}
              onChange={(event) =>
                setSearchText(event.target.value)
              }
              placeholder="Tìm mã đăng ký, tên khách hàng, số điện thoại..."
            />

            <button type="submit">
              Tìm kiếm
            </button>
          </form>
        </div>

        {error && (
          <div className="registration-error">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => void loadData()}
            >
              Thử lại
            </button>
          </div>
        )}

        {loading ? (
          <div className="admin-loading">
            Đang tải dữ liệu đăng ký...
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
                    <th>GÓI CƯỚC</th>
                    <th>GIÁ GÓI</th>
                    <th>NGÀY GỬI</th>
                    <th>TRẠNG THÁI</th>
                    <th>THAO TÁC</th>
                  </tr>
                </thead>

                <tbody>
                  {/* Nhóm tồn đọng từ các ngày trước */}
                  {overdueGroups.map(([dateKey, items]) => (
                    <Fragment key={`overdue-${dateKey}`}>
                      <tr className="registration-group-row">
                        <td colSpan={8}>
                          🔴 TỒN ĐỌNG NGÀY{' '}
                          {formatVietnamDay(dateKey)}
                          {' '}({items.length} yêu cầu)
                        </td>
                      </tr>

                      {renderRegistrationRows(items)}
                    </Fragment>
                  ))}

                  {/* Nhóm yêu cầu hôm nay */}
                  {todayItems.length > 0 && (
                    <>
                      <tr className="registration-group-row">
                        <td colSpan={8}>
                          📋 YÊU CẦU CẦN XỬ LÝ HÔM NAY
                          {' '}({todayItems.length} yêu cầu)
                        </td>
                      </tr>

                      {renderRegistrationRows(todayItems)}
                    </>
                  )}

                  {/* Nhóm yêu cầu trong tương lai */}
                  {futureItems.length > 0 && (
                    <>
                      <tr className="registration-group-row">
                        <td colSpan={8}>
                          YÊU CẦU CÓ NGÀY GỬI SAU HÔM NAY
                          {' '}({futureItems.length} yêu cầu)
                        </td>
                      </tr>

                      {renderRegistrationRows(futureItems)}
                    </>
                  )}

                  {/* Nhóm đã kết thúc */}
                  {completedItems.length > 0 && (
                    <>
                      <tr className="registration-group-row">
                        <td colSpan={8}>
                          ✓ ĐÃ KẾT THÚC
                          {' '}({completedItems.length} yêu cầu)
                        </td>
                      </tr>

                      {renderRegistrationRows(completedItems)}
                    </>
                  )}

                  {registrationItems.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="admin-empty"
                      >
                        Không tìm thấy yêu cầu đăng ký phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang */}
            <div className="registration-pagination">
              <span>
                Tổng cộng{' '}
                <strong>{data?.totalCount ?? 0}</strong>
                {' '}yêu cầu
              </span>

              <div>
                <button
                  type="button"
                  disabled={!data || page <= 1}
                  onClick={() =>
                    setPage((current) =>
                      Math.max(1, current - 1),
                    )
                  }
                >
                  ← Trước
                </button>

                <span>
                  Trang {data?.page ?? 1}
                  {' / '}
                  {Math.max(data?.totalPages ?? 1, 1)}
                </span>

                <button
                  type="button"
                  disabled={!data || page >= data.totalPages}
                  onClick={() =>
                    setPage((current) => current + 1)
                  }
                >
                  Sau →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Trạng thái tải chi tiết */}
      {detailLoading && (
        <div className="registration-detail-loading">
          <div>Đang tải thông tin chi tiết...</div>
        </div>
      )}

      {/* Modal chi tiết */}
      {selected && (
        <RegistrationDetailModal
          detail={selected}
          readOnly={readOnly}
          onClose={() => {
            setSelected(null)
            void loadData()
          }}
        />
      )}
    </section>
  )
}

export default AdminRegistrationsPage
