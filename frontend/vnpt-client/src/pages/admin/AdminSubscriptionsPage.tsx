import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  addSubscriptionContact,
  getExpiringSubscriptions,
  getSubscriptionContacts,
  getSubscriptions,
  type ExpiringSubscriptionsResponse,
  type SubscriptionContact,
  type SubscriptionItem,
} from '../../services/subscriptionAdminApi'
import './AdminSubscriptionsPage.css'

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'Active', label: 'Đang hoạt động' },
  { value: 'Expired', label: 'Đã hết hạn' },
  { value: 'PendingCancellation', label: 'Chờ hủy' },
  { value: 'Cancelled', label: 'Đã hủy' },
]

const RESULT_OPTIONS = [
  { value: 'NoAnswer', label: 'Không nghe máy' },
  { value: 'Interested', label: 'Khách hàng quan tâm' },
  { value: 'Renewed', label: 'Đã gia hạn' },
  { value: 'NotInterested', label: 'Không có nhu cầu' },
  { value: 'CallBack', label: 'Hẹn gọi lại' },
]

function formatDate(value: string | null | undefined) {
  if (!value) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('vi-VN').format(value) + 'đ'
}

function statusLabel(status: string) {
  return STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status
}

function resultLabel(result: string) {
  return RESULT_OPTIONS.find((item) => item.value === result)?.label ?? result
}

function AdminSubscriptionsPage() {
  const { token } = useAuth()

  const [items, setItems] = useState<SubscriptionItem[]>([])
  const [expiring, setExpiring] = useState<ExpiringSubscriptionsResponse>({
    alertDays: 7,
    totalCount: 0,
    items: [],
  })
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selected, setSelected] = useState<SubscriptionItem | null>(null)
  const [contacts, setContacts] = useState<SubscriptionContact[]>([])
  const [contactsLoading, setContactsLoading] = useState(false)
  const [savingContact, setSavingContact] = useState(false)
  const [contactResult, setContactResult] = useState('NoAnswer')
  const [contactNote, setContactNote] = useState('')
  const [followUpAt, setFollowUpAt] = useState('')
  const [contactError, setContactError] = useState('')

  const loadData = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const [list, expiringResult] = await Promise.all([
        getSubscriptions(token, {
          keyword: keyword.trim(),
          status,
          page,
          pageSize: 10,
        }),
        getExpiringSubscriptions(token),
      ])

      setItems(list.items)
      setTotalCount(list.totalCount)
      setTotalPages(Math.max(1, list.totalPages))
      setExpiring(expiringResult)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải danh sách thuê bao.',
      )
    } finally {
      setLoading(false)
    }
  }, [token, keyword, status, page])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const openContacts = async (item: SubscriptionItem) => {
    if (!token) return

    setSelected(item)
    setContacts([])
    setContactsLoading(true)
    setContactError('')
    setContactResult('NoAnswer')
    setContactNote('')
    setFollowUpAt('')

    try {
      const result = await getSubscriptionContacts(token, item.subscriptionId)
      setContacts(result)
    } catch (err) {
      setContactError(
        err instanceof Error ? err.message : 'Không thể tải lịch sử liên hệ.',
      )
    } finally {
      setContactsLoading(false)
    }
  }

  const saveContact = async () => {
    if (!token || !selected) return

    if (contactNote.length > 1000) {
      setContactError('Ghi chú không được vượt quá 1000 ký tự.')
      return
    }

    setSavingContact(true)
    setContactError('')

    try {
      await addSubscriptionContact(token, selected.subscriptionId, {
        result: contactResult,
        note: contactNote.trim() || null,
        followUpAt: followUpAt
          ? new Date(followUpAt).toISOString()
          : null,
      })

      const updatedContacts = await getSubscriptionContacts(
        token,
        selected.subscriptionId,
      )

      setContacts(updatedContacts)
      setContactNote('')
      setFollowUpAt('')
      await loadData()
    } catch (err) {
      setContactError(
        err instanceof Error ? err.message : 'Không thể lưu lịch sử liên hệ.',
      )
    } finally {
      setSavingContact(false)
    }
  }

  const search = () => {
    setPage(1)
    void loadData()
  }

  return (
    <div className="admin-dashboard subscription-page">
      <section className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">QUẢN LÝ KHÁCH HÀNG</span>
          <h1>Quản lý thuê bao</h1>
          <p>Theo dõi thời hạn sử dụng và lịch sử chăm sóc khách hàng.</p>
        </div>
        <div className="admin-date-chip">
          {totalCount} thuê bao
        </div>
      </section>

      <section className="subscription-alert-panel">
        <div className="subscription-alert-heading">
          <div>
            <span className="admin-eyebrow">NHẮC LỊCH CHĂM SÓC</span>
            <h2>Thuê bao còn đúng 7 ngày trước hạn</h2>
            <p>Nhân viên chủ động gọi điện thông báo và tư vấn gia hạn.</p>
          </div>
          <strong className="subscription-alert-count">
            {expiring.totalCount}
          </strong>
        </div>

        {expiring.totalCount === 0 ? (
          <p className="subscription-empty-alert">
            Hiện không có thuê bao nào cần gọi chăm sóc theo mốc 7 ngày.
          </p>
        ) : (
          <div className="subscription-expiring-list">
            {expiring.items.map((item) => (
              <article
                className="subscription-expiring-item"
                key={item.subscriptionId}
              >
                <div>
                  <strong>{item.customerName}</strong>
                  <span>{item.customerPhone}</span>
                  <small>
                    {item.serviceName} · {item.packageName || 'Chưa có gói'}
                  </small>
                </div>
                <div className="subscription-expiring-action">
                  <span>Hết hạn: {formatDate(item.expiresAt)}</span>
                  <button
                    type="button"
                    onClick={() => void openContacts(item)}
                  >
                    Ghi nhận cuộc gọi
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-panel subscription-list-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Danh sách thuê bao</h2>
            <p>Tìm kiếm và theo dõi trạng thái thuê bao của khách hàng.</p>
          </div>
        </div>

        <div className="subscription-filters">
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') search()
            }}
            placeholder="Tên khách hàng, số điện thoại hoặc mã đăng ký"
          />

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option value={option.value} key={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button type="button" onClick={search}>
            Tìm kiếm
          </button>
        </div>

        {error && <div className="subscription-error">{error}</div>}

        {loading ? (
          <div className="subscription-message">Đang tải dữ liệu thuê bao...</div>
        ) : items.length === 0 ? (
          <div className="subscription-message">
            Không tìm thấy thuê bao phù hợp.
          </div>
        ) : (
          <>
            <div className="subscription-table-wrap">
              <table className="subscription-table">
                <thead>
                  <tr>
                    <th>Khách hàng</th>
                    <th>Dịch vụ / Gói cước</th>
                    <th>Ngày bắt đầu</th>
                    <th>Ngày hết hạn</th>
                    <th>Giá đã đăng ký</th>
                    <th>Trạng thái</th>
                    <th>Chăm sóc</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.subscriptionId}>
                      <td>
                        <strong>{item.customerName}</strong>
                        <span>{item.customerPhone}</span>
                        <small>{item.requestCode}</small>
                      </td>
                      <td>
                        <strong>{item.serviceName}</strong>
                        <span>{item.packageName || '—'}</span>
                      </td>
                      <td>{formatDate(item.startAt)}</td>
                      <td>{formatDate(item.expiresAt)}</td>
                      <td>{formatPrice(item.priceSnapshot)}</td>
                      <td>
                        <span className={`subscription-status status-${item.status.toLowerCase()}`}>
                          {statusLabel(item.status)}
                        </span>
                      </td>
                      <td>
                        <button
                          className="subscription-history-button"
                          type="button"
                          onClick={() => void openContacts(item)}
                        >
                          Lịch sử liên hệ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="subscription-pagination">
              <span>
                Trang {page}/{totalPages} · {totalCount} thuê bao
              </span>
              <div>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Tiếp
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {selected && (
        <div
          className="subscription-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null)
          }}
        >
          <section
            className="subscription-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-modal-title"
          >
            <div className="subscription-modal-heading">
              <div>
                <span className="admin-eyebrow">CHĂM SÓC KHÁCH HÀNG</span>
                <h2 id="subscription-modal-title">Lịch sử liên hệ</h2>
                <p>
                  {selected.customerName} · {selected.customerPhone}
                </p>
              </div>
              <button
                type="button"
                className="subscription-modal-close"
                onClick={() => setSelected(null)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div className="subscription-contact-form">
              <h3>Ghi nhận cuộc gọi</h3>

              <label>
                Kết quả liên hệ
                <select
                  value={contactResult}
                  onChange={(event) => setContactResult(event.target.value)}
                >
                  {RESULT_OPTIONS.map((option) => (
                    <option value={option.value} key={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Ghi chú
                <textarea
                  value={contactNote}
                  onChange={(event) => setContactNote(event.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Nội dung trao đổi, nhu cầu của khách hàng..."
                />
              </label>

              <label>
                Ngày hẹn gọi lại (nếu có)
                <input
                  type="datetime-local"
                  value={followUpAt}
                  onChange={(event) => setFollowUpAt(event.target.value)}
                />
              </label>

              {contactError && (
                <div className="subscription-error">{contactError}</div>
              )}

              <button
                type="button"
                className="subscription-save-button"
                onClick={() => void saveContact()}
                disabled={savingContact}
              >
                {savingContact ? 'Đang lưu...' : 'Lưu lịch sử liên hệ'}
              </button>
            </div>

            <div className="subscription-contact-history">
              <h3>Các lần liên hệ trước</h3>

              {contactsLoading ? (
                <p>Đang tải lịch sử...</p>
              ) : contacts.length === 0 ? (
                <p>Chưa có lịch sử chăm sóc khách hàng.</p>
              ) : (
                <div className="subscription-contact-list">
                  {contacts.map((contact) => (
                    <article key={contact.subscriptionContactHistoryId}>
                      <div className="subscription-contact-meta">
                        <strong>{resultLabel(contact.result)}</strong>
                        <span>{formatDateTime(contact.contactedAt)}</span>
                      </div>
                      <p>{contact.note || 'Không có ghi chú.'}</p>
                      <small>Nhân viên: {contact.contactedByName}</small>
                      {contact.followUpAt && (
                        <small>
                          Hẹn gọi lại: {formatDateTime(contact.followUpAt)}
                        </small>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminSubscriptionsPage
