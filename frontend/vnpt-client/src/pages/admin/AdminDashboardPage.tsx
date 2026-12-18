
import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getAdminDashboard, type DashboardData } from '../../services/adminApi'

const labels: Record<string, string> = {
  Submitted: 'Mới gửi',
  Contacted: 'Đã liên hệ',
  Consulting: 'Đang tư vấn',
  PendingDocuments: 'Chờ hồ sơ',
  Approved: 'Đã duyệt',
  Rejected: 'Từ chối',
  Cancelled: 'Đã hủy',
  Completed: 'Hoàn thành',
}

const formatMoney = (value: number) =>
  `${Number(value || 0).toLocaleString('vi-VN')} đ`

function AdminDashboardPage() {
  const { token } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      if (!token) {
        setError('Bạn chưa đăng nhập.')
        setLoading(false)
        return
      }

      try {
        const result = await getAdminDashboard(token)
        if (active) setData(result)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không tải được dữ liệu.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [token])

  if (loading) return <div className="admin-loading">Đang tải Dashboard...</div>

  if (error) {
    return (
      <div className="admin-error-panel">
        <strong>Không thể tải dữ liệu</strong>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Tải lại</button>
      </div>
    )
  }

  if (!data) return null

  const cards = [
    ['Đăng ký hôm nay', data.today.registrations],
    ['Tổng đăng ký', data.summary.totalRegistrations],
    ['Đang xử lý', data.summary.pendingRegistrations],
    ['Đã hoàn thành', data.summary.completedRegistrations],
    ['Dịch vụ hoạt động', data.summary.activeServices],
    ['Gói cước hoạt động', data.summary.activePackages],
    ['Nhân viên hoạt động', data.summary.activeStaffAccounts],
    ['Đã từ chối', data.summary.rejectedRegistrations],
  ]

  const maxCount = Math.max(
    1,
    ...data.topServices.map(x => x.registrationCount),
  )

  const maxPackageRevenue = Math.max(
    1,
    ...data.revenueByPackage.map(x => x.revenue),
  )

  const maxEmployeeRevenue = Math.max(
    1,
    ...data.revenueByEmployee.map(x => x.revenue),
  )

  return (
    <div className="admin-dashboard">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">TRUNG TÂM ĐIỀU HÀNH</span>
          <h1>Tổng quan hệ thống</h1>
          <p>Theo dõi hoạt động đăng ký và doanh thu dịch vụ VNPT.</p>
        </div>
        <div className="admin-date-chip">
          {new Date().toLocaleDateString('vi-VN')}
        </div>
      </div>

      {/* DOANH THU */}
      <section className="admin-panel" style={{ marginBottom: 24 }}>
        <div className="admin-panel-heading">
          <div>
            <h2>Báo cáo doanh thu</h2>
            <p>
              Doanh thu được ghi nhận khi đăng ký chuyển sang trạng thái hoàn thành.
            </p>
          </div>
        </div>

        <div className="admin-stat-grid">
          <article className="admin-stat-card">
            <div className="admin-stat-icon green">₫</div>
            <div className="admin-stat-label">Doanh thu hôm nay</div>
            <div className="admin-stat-value">
              {formatMoney(data.today.revenue)}
            </div>
            <small>
              {data.today.completedRegistrations} đăng ký hoàn thành
            </small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon blue">₫</div>
            <div className="admin-stat-label">Doanh thu tháng này</div>
            <div className="admin-stat-value">
              {formatMoney(data.month.revenue)}
            </div>
            <small>
              {data.month.completedRegistrations} đăng ký hoàn thành
            </small>
          </article>
        </div>

        <div className="admin-secondary-grid" style={{ marginTop: 24 }}>
          <article>
            <div className="admin-panel-heading">
              <div>
                <h2>Doanh thu theo gói cước</h2>
                <p>Thống kê trong tháng hiện tại</p>
              </div>
            </div>

            {data.revenueByPackage.length === 0 ? (
              <div className="admin-empty">Chưa có doanh thu trong tháng.</div>
            ) : (
              <div className="admin-service-bars">
                {data.revenueByPackage.map(item => (
                  <div
                    className="admin-service-bar-item"
                    key={`${item.packageId}-${item.packageName}`}
                  >
                    <div className="admin-service-bar-label">
                      <span>{item.packageName}</span>
                      <strong>{formatMoney(item.revenue)}</strong>
                    </div>
                    <div className="admin-bar-track">
                      <div
                        className="admin-bar-fill"
                        style={{
                          width: `${item.revenue / maxPackageRevenue * 100}%`,
                        }}
                      />
                    </div>
                    <small>{item.registrationCount} đăng ký</small>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article>
            <div className="admin-panel-heading">
              <div>
                <h2>Doanh thu theo nhân viên</h2>
                <p>Người trực tiếp xác nhận hoàn thành</p>
              </div>
            </div>

            {data.revenueByEmployee.length === 0 ? (
              <div className="admin-empty">Chưa có doanh thu trong tháng.</div>
            ) : (
              <div className="admin-service-bars">
                {data.revenueByEmployee.map(item => (
                  <div
                    className="admin-service-bar-item"
                    key={item.employeeName}
                  >
                    <div className="admin-service-bar-label">
                      <span>{item.employeeName}</span>
                      <strong>{formatMoney(item.revenue)}</strong>
                    </div>
                    <div className="admin-bar-track">
                      <div
                        className="admin-bar-fill"
                        style={{
                          width: `${item.revenue / maxEmployeeRevenue * 100}%`,
                        }}
                      />
                    </div>
                    <small>{item.registrationCount} đăng ký</small>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      </section>

      {/* THỐNG KÊ */}
      <section className="admin-stat-grid">
        {cards.map(([label, value], index) => (
          <article className="admin-stat-card" key={String(label)}>
            <div className={`admin-stat-icon ${['blue', 'cyan', 'purple', 'green'][index % 4]}`}>
              {['▤', '▦', '◷', '✓'][index % 4]}
            </div>
            <div className="admin-stat-label">{label}</div>
            <div className="admin-stat-value">
              {Number(value).toLocaleString('vi-VN')}
            </div>
          </article>
        ))}
      </section>

      <section className="admin-secondary-grid">
        <article className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Tình trạng đăng ký</h2>
              <p>Số lượng yêu cầu theo trạng thái</p>
            </div>
          </div>

          {data.statusStatistics.length === 0 ? (
            <div className="admin-empty">Chưa có dữ liệu.</div>
          ) : (
            <div className="admin-status-list">
              {data.statusStatistics.map(item => (
                <div className="admin-status-row" key={item.status}>
                  <span className="admin-status-name">
                    {labels[item.status] || item.status}
                  </span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Dịch vụ được quan tâm</h2>
              <p>Top 5 dịch vụ theo lượt đăng ký</p>
            </div>
          </div>

          {data.topServices.length === 0 ? (
            <div className="admin-empty">Chưa có dữ liệu.</div>
          ) : (
            <div className="admin-service-bars">
              {data.topServices.map(item => (
                <div className="admin-service-bar-item" key={item.serviceId}>
                  <div className="admin-service-bar-label">
                    <span>{item.serviceName}</span>
                    <strong>{item.registrationCount}</strong>
                  </div>
                  <div className="admin-bar-track">
                    <div
                      className="admin-bar-fill"
                      style={{ width: `${item.registrationCount / maxCount * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* ĐĂNG KÝ GẦN ĐÂY */}
      <section className="admin-panel admin-recent-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Đăng ký mới nhất</h2>
            <p>8 yêu cầu đăng ký gần đây</p>
          </div>
        </div>

        {data.recentRegistrations.length === 0 ? (
          <div className="admin-empty">Chưa có yêu cầu đăng ký.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã yêu cầu</th>
                  <th>Khách hàng</th>
                  <th>Điện thoại</th>
                  <th>Dịch vụ</th>
                  <th>Trạng thái</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {data.recentRegistrations.map(item => (
                  <tr key={item.registrationRequestId}>
                    <td className="admin-request-code">{item.requestCode}</td>
                    <td>{item.customerName}</td>
                    <td>{item.customerPhone}</td>
                    <td>{item.serviceName}</td>
                    <td>
                      <span className="admin-status-badge">
                        {labels[item.status] || item.status}
                      </span>
                    </td>
                    <td>
                      {new Date(item.submittedAt).toLocaleString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="admin-data-note">
        Doanh thu tính theo giá gói cước tại thời điểm truy vấn và ngày xác nhận
        hoàn thành. Nếu giá gói cước được thay đổi, số liệu lịch sử có thể thay đổi.
      </p>
    </div>
  )
}

export default AdminDashboardPage
