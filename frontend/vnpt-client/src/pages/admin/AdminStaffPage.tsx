
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  createAdminStaff,
  getAdminStaff,
  getAdminStaffDetail,
  getStaffRoles,
  resetAdminStaffPassword,
  updateAdminStaff,
  updateAdminStaffStatus,
  type SaveStaffRequest,
  type StaffItem,
  type StaffListResponse,
  type StaffRole,
} from '../../services/staffAdminApi'
import './AdminStaffPage.css'

const EMPTY_FORM: SaveStaffRequest = {
  username: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  address: '',
  roleId: 0,
  hireDate: new Date().toISOString().slice(0, 10),
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Chưa đăng nhập'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function StaffStatus({ active }: { active: boolean }) {
  return (
    <span className={`staff-status ${active ? 'active' : 'inactive'}`}>
      <span />
      {active ? 'Đang hoạt động' : 'Đã khóa'}
    </span>
  )
}

function AdminStaffPage() {
  const { token, staff: currentStaff } = useAuth()

  const [data, setData] = useState<StaffListResponse | null>(null)
  const [roles, setRoles] = useState<StaffRole[]>([])
  const [keyword, setKeyword] = useState('')
  const [searchText, setSearchText] = useState('')
  const [roleCode, setRoleCode] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<SaveStaffRequest>(EMPTY_FORM)
const [passwordModal, setPasswordModal] = useState<{
  title: string
  username: string
  password: string
  description: string
} | null>(null)

const [copyMessage, setCopyMessage] = useState('')
  const loadData = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const result = await getAdminStaff(token, {
        keyword,
        roleCode,
        isActive: activeFilter,
        page,
        pageSize: 10,
      })

      setData(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách nhân viên.',
      )
    } finally {
      setLoading(false)
    }
  }, [token, keyword, roleCode, activeFilter, page])

  useEffect(() => {
    if (!token) return

    getStaffRoles(token)
      .then(setRoles)
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách chức vụ.',
        )
      })
  }, [token])

  useEffect(() => {
    void loadData()
  }, [loadData])

  function openCreateModal() {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      roleId: roles[0]?.roleId ?? 0,
      hireDate: new Date().toISOString().slice(0, 10),
    })
    setError('')
    setNotice('')
    setModalOpen(true)
  }

  async function openEditModal(item: StaffItem) {
    if (!token) return

    setError('')
    setNotice('')

    try {
      const detail = await getAdminStaffDetail(
        token,
        item.staffAccountId,
      )

      setEditingId(detail.staffAccountId)
      setForm({
        username: detail.username,
        fullName: detail.fullName,
        email: detail.email || '',
        phoneNumber: detail.phoneNumber || '',
        address: detail.employee?.address || '',
        roleId: detail.roleId,
        hireDate: detail.employee?.hireDate
          ? detail.employee.hireDate.slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      })

      setModalOpen(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải thông tin nhân viên.',
      )
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(1)
    setKeyword(searchText.trim())
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!token) return

    if (!form.roleId) {
      setError('Vui lòng chọn chức vụ.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (editingId) {
        await updateAdminStaff(token, editingId, form)
        setNotice('Cập nhật thông tin nhân viên thành công.')
      } else {
       const result = await createAdminStaff(token, form)

setPasswordModal({
  title: 'TẠO TÀI KHOẢN THÀNH CÔNG',
  username: result.username,
  password: result.temporaryPassword,
  description: `Đã tạo tài khoản cho ${form.fullName}. Hãy cung cấp mật khẩu tạm cho nhân viên qua kênh an toàn.`,
})

setCopyMessage('')
setNotice('Đã tạo tài khoản và hồ sơ nhân viên.')
      }

      setModalOpen(false)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể lưu thông tin nhân viên.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(item: StaffItem) {
    if (!token) return

    const nextStatus = !item.isActive

    if (
      !nextStatus &&
      item.staffAccountId === currentStaff?.staffAccountId
    ) {
      window.alert('Bạn không thể tự khóa tài khoản đang đăng nhập.')
      return
    }

    const confirmed = window.confirm(
      nextStatus
        ? `Bạn có chắc muốn mở khóa tài khoản ${item.username}?`
        : `Bạn có chắc muốn khóa tài khoản ${item.username}?`,
    )

    if (!confirmed) return

    setError('')
    setNotice('')

    try {
      await updateAdminStaffStatus(
        token,
        item.staffAccountId,
        nextStatus,
      )

      setNotice(
        nextStatus
          ? 'Đã mở khóa tài khoản.'
          : 'Đã khóa tài khoản.',
      )

      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái tài khoản.',
      )
    }
  }

  async function handleResetPassword(item: StaffItem) {
    if (!token) return

    const confirmed = window.confirm(
      `Cấp mật khẩu tạm mới cho tài khoản ${item.username}?`,
    )

    if (!confirmed) return

    setError('')
    setNotice('')

    try {
      const result = await resetAdminStaffPassword(
        token,
        item.staffAccountId,
      )

    setPasswordModal({
  title: 'CẤP LẠI MẬT KHẨU THÀNH CÔNG',
  username: result.username,
  password: result.temporaryPassword,
  description:
    'Mật khẩu tạm đã được tạo. Hãy sao chép và cung cấp cho nhân viên qua kênh an toàn.',
})

setCopyMessage('')

      setNotice(`Đã cấp lại mật khẩu cho ${item.username}.`)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cấp lại mật khẩu.',
      )
    }
  }
async function handleCopyPassword() {
  if (!passwordModal?.password) return

  try {
    await navigator.clipboard.writeText(passwordModal.password)
    setCopyMessage('Đã sao chép mật khẩu thành công!')
  } catch {
    setCopyMessage(
      'Không thể tự động sao chép. Hãy chọn và sao chép mật khẩu bên trên.',
    )
  }
}
  function updateForm<K extends keyof SaveStaffRequest>(
    key: K,
    value: SaveStaffRequest[K],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  }

  return (
    <section className="admin-staff-page">
      <div className="admin-page-heading staff-page-heading">
        <div>
          <span className="admin-eyebrow">QUẢN TRỊ HỆ THỐNG</span>
          <h1>Quản lý CBNV</h1>
          <p>
            Quản lý tài khoản đăng nhập, hồ sơ nhân viên và chức vụ trong hệ thống VNPT.
          </p>
        </div>

        <button
          className="staff-primary-button"
          onClick={openCreateModal}
          disabled={roles.length === 0}
        >
          + Thêm nhân viên
        </button>
      </div>

      <div className="staff-summary-grid">
        <div className="staff-summary-card">
          <span>Tổng nhân viên</span>
          <strong>{data?.totalCount ?? '—'}</strong>
        </div>
        <div className="staff-summary-card">
          <span>Đang hiển thị</span>
          <strong>{data?.items.length ?? '—'}</strong>
        </div>
        <div className="staff-summary-card">
          <span>Số chức vụ</span>
          <strong>{roles.length || '—'}</strong>
        </div>
        <div className="staff-summary-card">
          <span>Trang hiện tại</span>
          <strong>
            {data
              ? `${data.page}/${Math.max(data.totalPages, 1)}`
              : '—'}
          </strong>
        </div>
      </div>

      {error && (
        <div className="staff-alert error">
          <span>{error}</span>
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      {notice && (
        <div className="staff-alert success">
          <span>{notice}</span>
          <button onClick={() => setNotice('')}>×</button>
        </div>
      )}

      <div className="staff-panel">
        <div className="staff-toolbar">
          <form className="staff-search" onSubmit={handleSearch}>
            <span>⌕</span>
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Tìm tên, tài khoản, mã nhân viên, số điện thoại..."
            />
            <button type="submit">Tìm kiếm</button>
          </form>

          <select
            value={roleCode}
            onChange={(event) => {
              setRoleCode(event.target.value)
              setPage(1)
            }}
            aria-label="Lọc theo chức vụ"
          >
            <option value="">Tất cả chức vụ</option>
            {roles.map((role) => (
              <option key={role.roleId} value={role.roleCode}>
                {role.roleName}
              </option>
            ))}
          </select>

          <select
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value)
              setPage(1)
            }}
            aria-label="Lọc trạng thái"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Đã khóa</option>
          </select>

          <button
            className="staff-refresh-button"
            onClick={() => void loadData()}
          >
            ↻ Làm mới
          </button>
        </div>

        {loading ? (
          <div className="admin-loading">Đang tải danh sách nhân viên...</div>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table staff-table">
                <thead>
                  <tr>
                    <th>NHÂN VIÊN</th>
                    <th>TÀI KHOẢN</th>
                    <th>CHỨC VỤ</th>
                    <th>LIÊN HỆ</th>
                    <th>ĐĂNG NHẬP GẦN NHẤT</th>
                    <th>TRẠNG THÁI</th>
                    <th>THAO TÁC</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((item) => (
                    <tr key={item.staffAccountId}>
                      <td>
                        <div className="staff-person">
                          <div className="staff-avatar">
                            {item.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{item.fullName}</strong>
                            <small>{item.employeeCode || 'Chưa có mã NV'}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{item.username}</strong>
                        {item.mustChangePassword && (
                          <small className="staff-password-warning">
                            Cần đổi mật khẩu
                          </small>
                        )}
                      </td>
                      <td>
                        <span className="staff-role">{item.roleName}</span>
                      </td>
                      <td>
                        <span>{item.phoneNumber || '—'}</span>
                        <small className="staff-contact-email">
                          {item.email || 'Chưa có email'}
                        </small>
                      </td>
                      <td>{formatDate(item.lastLoginAt)}</td>
                      <td><StaffStatus active={item.isActive} /></td>
                      <td>
                        <div className="staff-actions">
                          <button
                            className="staff-action-edit"
                            onClick={() => void openEditModal(item)}
                          >
                            Sửa
                          </button>
                          <button
                            className="staff-action-reset"
                            onClick={() => void handleResetPassword(item)}
                          >
                            Cấp MK
                          </button>
                          <button
                            className={item.isActive
                              ? 'staff-action-lock'
                              : 'staff-action-unlock'}
                            onClick={() => void handleToggleStatus(item)}
                          >
                            {item.isActive ? 'Khóa' : 'Mở khóa'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {(!data || data.items.length === 0) && (
                    <tr>
                      <td colSpan={7} className="admin-empty">
                        Không tìm thấy nhân viên phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="staff-pagination">
              <span>
                Tổng cộng <strong>{data?.totalCount ?? 0}</strong> nhân viên
              </span>

              <div>
                <button
                  disabled={!data || page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  ← Trước
                </button>
                <span>
                  Trang {data?.page ?? 1} / {Math.max(data?.totalPages ?? 1, 1)}
                </span>
                <button
                  disabled={!data || page >= data.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Sau →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <div
          className="staff-modal-backdrop"
          onMouseDown={() => !saving && setModalOpen(false)}
        >
          <section
            className="staff-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="staff-modal-header">
              <div>
                <span className="admin-eyebrow">HỒ SƠ NHÂN SỰ</span>
                <h2>{editingId ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới'}</h2>
                <p>
                  {editingId
                    ? 'Chỉnh sửa thông tin và chức vụ nhân viên.'
                    : 'Tài khoản đăng nhập và hồ sơ nhân viên sẽ được tạo cùng lúc.'}
                </p>
              </div>
              <button
                type="button"
                className="staff-modal-close"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="staff-form-grid">
                <label>
                  Tên đăng nhập *
                  <input
                    required
                    maxLength={100}
                    value={form.username}
                    onChange={(event) =>
                      updateForm('username', event.target.value)
                    }
                    disabled={Boolean(editingId)}
                    placeholder="Ví dụ: nguyenvana"
                  />
                  {editingId && (
                    <small>Tên đăng nhập hiện chưa hỗ trợ thay đổi.</small>
                  )}
                </label>

                <label>
                  Họ và tên *
                  <input
                    required
                    maxLength={150}
                    value={form.fullName}
                    onChange={(event) =>
                      updateForm('fullName', event.target.value)
                    }
                    placeholder="Nhập họ và tên"
                  />
                </label>

                <label>
                  Email
                  <input
                    type="email"
                    maxLength={150}
                    value={form.email}
                    onChange={(event) =>
                      updateForm('email', event.target.value)
                    }
                    placeholder="example@vnpt.vn"
                  />
                </label>

                <label>
                  Số điện thoại
                  <input
                    maxLength={20}
                    value={form.phoneNumber}
                    onChange={(event) =>
                      updateForm('phoneNumber', event.target.value)
                    }
                    placeholder="Nhập số điện thoại"
                  />
                </label>

                <label>
                  Chức vụ *
                  <select
                    required
                    value={form.roleId || ''}
                    onChange={(event) =>
                      updateForm('roleId', Number(event.target.value))
                    }
                  >
                    <option value="">-- Chọn chức vụ --</option>
                    {roles.map((role) => (
                      <option key={role.roleId} value={role.roleId}>
                        {role.roleName}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Ngày vào làm
                  <input
                    type="date"
                    value={form.hireDate}
                    onChange={(event) =>
                      updateForm('hireDate', event.target.value)
                    }
                  />
                </label>

                <label className="staff-form-full">
                  Địa chỉ
                  <input
                    maxLength={300}
                    value={form.address}
                    onChange={(event) =>
                      updateForm('address', event.target.value)
                    }
                    placeholder="Địa chỉ nhân viên"
                  />
                </label>
              </div>

              {!editingId && (
                <div className="staff-form-hint">
                  <strong>Lưu ý:</strong> Hệ thống tự tạo mật khẩu tạm thời.
                  Nhân viên cần đổi mật khẩu sau khi đăng nhập.
                </div>
              )}

              {error && (
                <div className="staff-alert error">{error}</div>
              )}

              <div className="staff-modal-actions">
                <button
                  type="button"
                  className="staff-cancel-button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="staff-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Đang lưu...'
                    : editingId
                      ? 'Lưu thay đổi'
                      : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </section>
        </div>
    
      )}

      {passwordModal && (
        <div
          className="staff-password-backdrop"
          onMouseDown={() => setPasswordModal(null)}
        >
          <section
            className="staff-password-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="staff-password-icon">✓</div>

            <h2>{passwordModal.title}</h2>

            <p>{passwordModal.description}</p>

            <div className="staff-password-account">
              <span>Tài khoản đăng nhập</span>
              <strong>{passwordModal.username}</strong>
            </div>

            <label className="staff-password-label">
              MẬT KHẨU TẠM THỜI
            </label>

            <div className="staff-password-copy-row">
              <input
                type="text"
                value={passwordModal.password}
                readOnly
                onFocus={(event) => event.currentTarget.select()}
              />

              <button
                type="button"
                onClick={() => void handleCopyPassword()}
              >
                ▢ Sao chép
              </button>
            </div>

            {copyMessage && (
              <div className="staff-password-copy-message">
                {copyMessage}
              </div>
            )}

            <div className="staff-password-warning-box">
              <strong>Lưu ý bảo mật</strong>
              <span>
                Chỉ cung cấp mật khẩu tạm cho đúng nhân viên.
                Nhân viên cần đổi mật khẩu sau khi đăng nhập.
              </span>
            </div>

            <button
              type="button"
              className="staff-password-close"
              onClick={() => setPasswordModal(null)}
            >
              Đóng
            </button>
          </section>
        </div>
      )}
    </section>
  )
}

export default AdminStaffPage
