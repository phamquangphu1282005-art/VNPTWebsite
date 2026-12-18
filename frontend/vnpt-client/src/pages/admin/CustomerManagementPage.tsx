import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  getCustomers,
  getCustomerDetail,
  type CustomerItem,
  type CustomerListResponse,
  type CustomerDetail,
} from '../../services/customerAdminApi'
import './CustomerManagementPage.css'

function formatDate(value?: string | null) {
  if (!value) return 'Chưa cập nhật'
  return new Date(value).toLocaleDateString('vi-VN')
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Chưa cập nhật'
  return new Date(value).toLocaleString('vi-VN')
}

function CustomerManagementPage() {
  const { token } = useAuth()

  const [data, setData] = useState<CustomerListResponse | null>(null)
  const [keyword, setKeyword] = useState('')
  const [search, setSearch] = useState('')
  const [isActive, setIsActive] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [detail, setDetail] = useState<CustomerDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const loadCustomers = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const result = await getCustomers(token, {
        keyword: search,
        isActive,
        page,
        pageSize: 10,
      })
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải khách hàng.')
    } finally {
      setLoading(false)
    }
  }, [token, search, isActive, page])

  useEffect(() => {
    void loadCustomers()
  }, [loadCustomers])

  async function openCustomerDetail(customerId: number) {
    if (!token) return

    setDetail(null)
    setDetailError('')
    setDetailLoading(true)

    try {
      const result = await getCustomerDetail(token, customerId)
      setDetail(result)
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'Không thể tải hồ sơ khách hàng.',
      )
    } finally {
      setDetailLoading(false)
    }
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setSearch(keyword.trim())
    setDetail(null)
  }

  function changeFilter(value: string) {
    setIsActive(value)
    setPage(1)
    setDetail(null)
  }

  return (
    <div className="customer-management">
      <div className="customer-page-heading">
        <div>
          <span className="customer-eyebrow">QUẢN LÝ DỮ LIỆU</span>
          <h1>Quản lý khách hàng</h1>
          <p>Tra cứu thông tin và theo dõi lịch sử đăng ký dịch vụ của khách hàng.</p>
        </div>

        <div className="customer-total">
          <strong>{data?.totalCount ?? 0}</strong>
          <span>Tổng khách hàng</span>
        </div>
      </div>

      <form className="customer-toolbar" onSubmit={handleSearch}>
        <input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm mã khách hàng, họ tên, số điện thoại, email..."
        />

        <select
          value={isActive}
          onChange={(event) => changeFilter(event.target.value)}
          aria-label="Lọc trạng thái khách hàng"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="true">Đang hoạt động</option>
          <option value="false">Ngừng hoạt động</option>
        </select>

        <button type="submit">Tìm kiếm</button>
      </form>

      {error && <div className="customer-error">{error}</div>}

      <div className="customer-table-wrap">
        <table className="customer-table">
          <thead>
            <tr>
              <th>Mã khách hàng</th>
              <th>Khách hàng</th>
              <th>Liên hệ</th>
              <th>Địa chỉ</th>
              <th>Số đăng ký</th>
              <th>Ngày tạo</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="customer-empty">Đang tải dữ liệu...</td>
              </tr>
            ) : data?.items.length ? (
              data.items.map((customer: CustomerItem) => (
                <tr key={customer.customerId}>
                  <td><strong>{customer.customerCode}</strong></td>
                  <td>
                    <strong>{customer.fullName}</strong>
                    <small>{customer.email || 'Chưa có email'}</small>
                  </td>
                  <td>{customer.phoneNumber}</td>
                  <td>
                    {[
                      customer.address,
                      customer.ward,
                      customer.district,
                      customer.province,
                    ].filter(Boolean).join(', ') || 'Chưa cập nhật'}
                  </td>
                  <td>{customer.registrationCount}</td>
                  <td>{formatDate(customer.createdAt)}</td>
                  <td>
                    <span className={`customer-status ${customer.isActive ? 'active' : 'inactive'}`}>
                      {customer.isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="customer-detail-button"
                      onClick={() => void openCustomerDetail(customer.customerId)}
                    >
                      Xem hồ sơ
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="customer-empty">Không tìm thấy khách hàng.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="customer-pagination">
        <span>
          Trang {data?.page ?? 1} / {Math.max(data?.totalPages ?? 1, 1)}
          {' '}· {data?.totalCount ?? 0} khách hàng
        </span>

        <div>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Trước
          </button>
          <button
            type="button"
            disabled={!data || page >= data.totalPages || loading}
            onClick={() => setPage((value) => value + 1)}
          >
            Sau
          </button>
        </div>
      </div>

      {detailLoading && (
        <div className="customer-detail-panel">
          Đang tải hồ sơ khách hàng...
        </div>
      )}

      {detailError && (
        <div className="customer-error">{detailError}</div>
      )}

      {detail && (
        <section className="customer-detail-panel">
          <div className="customer-detail-heading">
            <div>
              <span className="customer-eyebrow">HỒ SƠ KHÁCH HÀNG</span>
              <h2>{detail.customer.fullName}</h2>
              <p>{detail.customer.customerCode}</p>
            </div>

            <button
              type="button"
              className="customer-close-button"
              onClick={() => setDetail(null)}
            >
              Đóng hồ sơ ✕
            </button>
          </div>

          <div className="customer-detail-grid">
            <div>
              <span>Số điện thoại</span>
              <strong>{detail.customer.phoneNumber}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{detail.customer.email || 'Chưa cập nhật'}</strong>
            </div>
            <div>
              <span>Địa chỉ</span>
              <strong>
                {[
                  detail.customer.address,
                  detail.customer.ward,
                  detail.customer.district,
                  detail.customer.province,
                ].filter(Boolean).join(', ') || 'Chưa cập nhật'}
              </strong>
            </div>
            <div>
              <span>Trạng thái</span>
              <strong>{detail.customer.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}</strong>
            </div>
            <div>
              <span>Ngày tạo hồ sơ</span>
              <strong>{formatDateTime(detail.customer.createdAt)}</strong>
            </div>
            <div>
              <span>Cập nhật gần nhất</span>
              <strong>{formatDateTime(detail.customer.updatedAt)}</strong>
            </div>
          </div>

          <div className="customer-registration-heading">
            <h3>Lịch sử đăng ký dịch vụ</h3>
            <span>{detail.registrationCount} lượt đăng ký</span>
          </div>

          {detail.registrations.length === 0 ? (
            <div className="customer-empty-detail">
              Khách hàng chưa có lịch sử đăng ký dịch vụ.
            </div>
          ) : (
            <div className="customer-registration-list">
              {detail.registrations.map((registration) => (
                <article
                  className="customer-registration-card"
                  key={registration.registrationRequestId}
                >
                  <div className="customer-registration-top">
                    <div>
                      <strong>{registration.requestCode}</strong>
                      <small>{formatDateTime(registration.submittedAt)}</small>
                    </div>
                    <span className="customer-registration-status">
                      {registration.status}
                    </span>
                  </div>

                  <div className="customer-registration-info">
                    <div>
                      <span>Dịch vụ</span>
                      <strong>{registration.serviceName}</strong>
                    </div>
                    <div>
  <span>Thời hạn đăng ký</span>
  <strong>
    {registration.durationMonths != null
      ? `${registration.durationMonths} tháng`
      : '—'}
  </strong>
</div>

<div>
  <span>Giá đã chốt khi đăng ký</span>
  <strong>
    {registration.packagePrice == null
      ? 'Chưa có dữ liệu'
      : `${registration.packagePrice.toLocaleString('vi-VN')} đ`}
  </strong>
</div>
                    <div>
                      <span>Địa chỉ lắp đặt</span>
                      <strong>{registration.installationAddress || 'Chưa cập nhật'}</strong>
                    </div>
                  </div>

                  <div className="customer-history">
                    <h4>Lịch sử xử lý</h4>

                    {registration.history.length === 0 ? (
                      <p>Chưa có lịch sử xử lý.</p>
                    ) : (
                      <div className="customer-history-list">
                        {registration.history.map((history, index) => (
                          <div
                            className="customer-history-item"
                            key={`${history.changedAt}-${index}`}
                          >
                            <span className="customer-history-dot" />
                            <div>
                              <strong>
                                {history.previousStatus
                                  ? `${history.previousStatus} → ${history.newStatus}`
                                  : history.newStatus}
                              </strong>
                              <small>
                                {formatDateTime(history.changedAt)}
                                {' · '}
                                {history.changedByName || 'Chưa xác định người xử lý'}
                              </small>
                              {history.note && <p>{history.note}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default CustomerManagementPage
