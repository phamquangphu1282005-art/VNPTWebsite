import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  getManagerStaff,
  type ManagerStaffItem,
} from '../../services/managerStaffApi'
import './ManagerStaffPage.css'

function formatDate(value: string) {
  if (!value) return '—'

  return new Date(value).toLocaleDateString('vi-VN')
}

function ManagerStaffPage() {
  const { token } = useAuth()

  const [items, setItems] = useState<ManagerStaffItem[]>([])
  const [keyword, setKeyword] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [performanceNote, setPerformanceNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(keyword.trim())
      setPage(1)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [keyword])

  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function loadStaff() {
      setLoading(true)
      setError('')

      try {
        const result = await getManagerStaff(token!, {
          keyword: search || undefined,
          isActive:
            status === 'active'
              ? true
              : status === 'inactive'
                ? false
                : undefined,
          page,
          pageSize: 10,
        })

        if (cancelled) return

        setItems(result.items)
        setTotalCount(result.totalCount)
        setTotalPages(Math.max(result.totalPages, 1))
        setPerformanceNote(result.performanceNote)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải dữ liệu nhân viên.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadStaff()

    return () => {
      cancelled = true
    }
  }, [token, search, status, page])

  const activeOnPage = items.filter(x => x.isActive).length
  const completedOnPage = items.reduce(
    (sum, x) => sum + x.completedThisMonth,
    0,
  )

  return (
    <div className="manager-staff-page">
      <div className="manager-staff-heading">
        <div>
          <span className="manager-staff-eyebrow">
            QUẢN LÝ NHÂN SỰ
          </span>
          <h1>Nhân sự & hiệu suất</h1>
          <p>
            Theo dõi danh sách nhân viên và số đăng ký đã hoàn tất.
          </p>
        </div>
      </div>

      <div className="manager-staff-stats">
        <div className="manager-staff-stat">
          <span>Tổng nhân viên theo bộ lọc</span>
          <strong>{totalCount}</strong>
        </div>

        <div className="manager-staff-stat">
          <span>Đang hoạt động trong trang</span>
          <strong>{activeOnPage}</strong>
        </div>

        <div className="manager-staff-stat">
          <span>Đăng ký hoàn tất trong tháng (trang hiện tại)</span>
          <strong>{completedOnPage}</strong>
        </div>
      </div>

      <section className="manager-staff-panel">
        <div className="manager-staff-toolbar">
          <input
            type="search"
            value={keyword}
            onChange={event => setKeyword(event.target.value)}
            placeholder="Tìm theo tên, tài khoản hoặc mã nhân viên..."
            aria-label="Tìm nhân viên"
          />

          <select
            value={status}
            onChange={event => {
              setStatus(event.target.value)
              setPage(1)
            }}
            aria-label="Lọc trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Đã khóa</option>
          </select>
        </div>

        {error && (
          <div className="manager-staff-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="manager-staff-empty">
            Đang tải danh sách nhân viên...
          </div>
        ) : items.length === 0 ? (
          <div className="manager-staff-empty">
            Không tìm thấy nhân viên phù hợp.
          </div>
        ) : (
          <div className="manager-staff-table-wrap">
            <table className="manager-staff-table">
              <thead>
                <tr>
                  <th>Nhân viên</th>
                  <th>Tài khoản</th>
                  <th>Ngày vào làm</th>
                  <th>Hoàn tất tháng này</th>
                  <th>Tổng hoàn tất</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {items.map(item => (
                  <tr key={item.staffAccountId}>
                    <td>
                      <strong>{item.fullName}</strong>
                      <small>{item.employeeCode}</small>
                    </td>

                    <td>{item.username}</td>

                    <td>{formatDate(item.hireDate)}</td>

                    <td>
                      <strong className="manager-staff-number">
                        {item.completedThisMonth}
                      </strong>
                    </td>

                    <td>{item.completedTotal}</td>

                    <td>
                      <span
                        className={
                          item.isActive
                            ? 'manager-staff-status active'
                            : 'manager-staff-status inactive'
                        }
                      >
                        {item.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="manager-staff-pagination">
          <span>
            Trang {page}/{totalPages}
          </span>

          <div>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(value => Math.max(1, value - 1))}
            >
              Trang trước
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage(value => Math.min(totalPages, value + 1))
              }
            >
              Trang sau
            </button>
          </div>
        </div>
      </section>

      {performanceNote && (
        <p className="manager-staff-note">
          Lưu ý: {performanceNote}
        </p>
      )}
    </div>
  )
}

export default ManagerStaffPage
