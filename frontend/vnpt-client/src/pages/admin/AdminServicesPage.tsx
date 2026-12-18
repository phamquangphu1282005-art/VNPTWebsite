
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  createAdminPackage,
  createAdminService,
  getAdminServices,
  updateAdminPackage,
  updateAdminPackageStatus,
  updateAdminService,
  updateAdminServiceStatus,
  uploadServiceImage,
  type AdminService,
  type AdminServicePackage,
  type SavePackageRequest,
  type SaveServiceRequest,
} from '../../services/adminServicesApi'
import './Admin.css'

const emptyService: SaveServiceRequest = {
  serviceCode: '',
  serviceName: '',
  slug: '',
  shortDescription: '',
  description: '',
  thumbnailUrl: '',
  isActive: true,
  displayOrder: 0,
}

const emptyPackage: SavePackageRequest = {
  packageCode: '',
  packageName: '',
  description: '',
  thumbnailUrl: '',
  price: 0,
  billingCycle: 'Monthly',
  speedDescription: '',
  contractDurationMonths: null,
  isActive: true,
  displayOrder: 0,
 durationOptions: [],
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatBillingCycle(value: string) {
  const labels: Record<string, string> = {
    Monthly: 'Theo tháng',
    Yearly: 'Theo năm',
    OneTime: 'Một lần',
  }

  return labels[value] || value
}

function AdminServicesPage() {
  const { token } = useAuth()

  const [services, setServices] = useState<AdminService[]>([])
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [serviceModal, setServiceModal] = useState(false)
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null)
  const [serviceForm, setServiceForm] =
    useState<SaveServiceRequest>(emptyService)

  const [packageModal, setPackageModal] = useState(false)
  const [editingPackageId, setEditingPackageId] = useState<number | null>(null)
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [packageForm, setPackageForm] =
    useState<SavePackageRequest>(emptyPackage)

  const loadServices = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const result = await getAdminServices(token, keyword)
      setServices(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách dịch vụ.')
    } finally {
      setLoading(false)
    }
  }, [token, keyword])

  useEffect(() => {
    void loadServices()
  }, [loadServices])

  function openCreateService() {
    setEditingServiceId(null)
    setServiceForm({ ...emptyService })
    setError('')
    setServiceModal(true)
  }

  function openEditService(service: AdminService) {
    setEditingServiceId(service.serviceId)
    setServiceForm({
      serviceCode: service.serviceCode,
      serviceName: service.serviceName,
      slug: service.slug,
      shortDescription: service.shortDescription || '',
      description: service.description || '',
      thumbnailUrl: service.thumbnailUrl || '',
      isActive: service.isActive,
      displayOrder: service.displayOrder,
    })
    setError('')
    setServiceModal(true)
  }

  async function submitService(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if (!token) return

  setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingServiceId) {
        await updateAdminService(token, editingServiceId, serviceForm)
        setSuccess('Cập nhật dịch vụ thành công.')
      } else {
        await createAdminService(token, serviceForm)
        setSuccess('Thêm dịch vụ thành công.')
      }

      setServiceModal(false)
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được dịch vụ.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleService(service: AdminService) {
    if (!token) return

    const action = service.isActive ? 'ngừng kinh doanh' : 'mở kinh doanh'

    if (!window.confirm(`Bạn có chắc muốn ${action} dịch vụ "${service.serviceName}"?`)) {
      return
    }

    setError('')
    setSuccess('')

    try {
      await updateAdminServiceStatus(token, service.serviceId, !service.isActive)
      setSuccess('Đã cập nhật trạng thái dịch vụ.')
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được trạng thái.')
    }
  }

  function openCreatePackage(serviceId: number) {
    setSelectedServiceId(serviceId)
    setEditingPackageId(null)
  setPackageForm({
  ...emptyPackage,
  durationOptions: emptyPackage.durationOptions.map(option => ({
    ...option,
  })),
})
    setError('')
    setPackageModal(true)
  }
function openEditPackage(
  serviceId: number,
  item: AdminServicePackage,
) {
  setSelectedServiceId(serviceId)
  setEditingPackageId(item.servicePackageId)

  setPackageForm({
    packageCode: item.packageCode,
    packageName: item.packageName,
    description: item.description || '',
    thumbnailUrl: item.thumbnailUrl || '',
    price: item.price,
    billingCycle: item.billingCycle,
    speedDescription: item.speedDescription || '',
    contractDurationMonths: item.contractDurationMonths,
    isActive: item.isActive,
    displayOrder: item.displayOrder,

    durationOptions: (item.durationOptions || []).map(option => ({
      durationMonths: option.durationMonths,
      price: option.price,
      isActive: option.isActive,
      displayOrder: option.displayOrder,
    })),
  })

  setError('')
  setPackageModal(true)
}

  async function submitPackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!token || !selectedServiceId) return
    const activeOptions = packageForm.durationOptions.filter(
  option => option.isActive,
)

if (activeOptions.length === 0) {
  setError('Vui lòng bật ít nhất một thời hạn đăng ký.')
  return
}

const invalidDuration = packageForm.durationOptions.some(
  option =>
    !Number.isInteger(option.durationMonths) ||
    option.durationMonths < 1 ||
    option.durationMonths > 120,
)

if (invalidDuration) {
  setError('Thời hạn đăng ký phải từ 1 đến 120 tháng.')
  return
}

const invalidPrice = packageForm.durationOptions.some(
  option => !Number.isFinite(option.price) || option.price < 0,
)

if (invalidPrice) {
  setError('Giá của từng thời hạn phải lớn hơn hoặc bằng 0.')
  return
}

const durationValues = packageForm.durationOptions.map(
  option => option.durationMonths,
)

if (new Set(durationValues).size !== durationValues.length) {
  setError('Không được tạo hai lựa chọn có cùng số tháng.')
  return
}

const packageRequest: SavePackageRequest = {
  ...packageForm,
  price: activeOptions
    .slice()
    .sort((a, b) => a.durationMonths - b.durationMonths)[0].price,
}

setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingPackageId) {
        await updateAdminPackage(token, editingPackageId, packageRequest)
        setSuccess('Cập nhật gói cước thành công.')
      } else {
        await createAdminPackage(token, selectedServiceId, packageRequest)
        setSuccess('Thêm gói cước thành công.')
      }

      setPackageModal(false)
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được gói cước.')
    } finally {
      setSaving(false)
    }
  }

  async function togglePackage(item: AdminServicePackage) {
    if (!token) return

    const action = item.isActive ? 'ngừng bán' : 'mở bán'

    if (!window.confirm(`Bạn có chắc muốn ${action} gói "${item.packageName}"?`)) {
      return
    }

    setError('')
    setSuccess('')

    try {
      await updateAdminPackageStatus(
        token,
        item.servicePackageId,
        !item.isActive,
      )
      setSuccess('Đã cập nhật trạng thái gói cước.')
      await loadServices()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được gói cước.')
    }
  }

  const totalPackages = services.reduce(
    (total, service) => total + service.packages.length,
    0,
  )

  const activeServices = services.filter(x => x.isActive).length

  return (
    <div className="admin-services">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">QUẢN LÝ DANH MỤC</span>
          <h1>Dịch vụ & gói cước</h1>
          <p>Quản lý dịch vụ Internet, Camera, WiFi và các gói kinh doanh.</p>
        </div>

        <button
          className="service-primary-button"
          onClick={openCreateService}
        >
          + Thêm dịch vụ
        </button>
      </div>

      {error && (
        <div className="service-alert error">
          <span>{error}</span>
          <button onClick={() => setError('')}>Đóng</button>
        </div>
      )}

      {success && (
        <div className="service-alert success">
          <span>{success}</span>
          <button onClick={() => setSuccess('')}>Đóng</button>
        </div>
      )}

      <div className="service-summary">
        <div className="service-summary-card">
          <span>Tổng dịch vụ</span>
          <strong>{services.length}</strong>
        </div>
        <div className="service-summary-card">
          <span>Đang kinh doanh</span>
          <strong>{activeServices}</strong>
        </div>
        <div className="service-summary-card">
          <span>Tổng gói cước</span>
          <strong>{totalPackages}</strong>
        </div>
      </div>

      <section className="service-management-panel">
        <div className="service-toolbar">
          <div>
            <h2>Danh sách dịch vụ</h2>
            <p>Chọn dịch vụ để quản lý các gói cước trực thuộc.</p>
          </div>

          <form
            className="service-search"
            onSubmit={event => {
              event.preventDefault()
              void loadServices()
            }}
          >
            <input
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
              placeholder="Tìm mã hoặc tên dịch vụ..."
            />
            <button type="submit">Tìm kiếm</button>
          </form>
        </div>

        {loading ? (
          <div className="admin-loading">Đang tải dữ liệu...</div>
        ) : services.length === 0 ? (
          <div className="admin-empty">Chưa có dịch vụ nào.</div>
        ) : (
          <div className="service-list">
            {services.map(service => (
              <article className="service-item" key={service.serviceId}>
                <div className="service-item-header">
                  <div className="service-item-info">
                    <div className="service-item-title">
                      <h3>{service.serviceName}</h3>
                      <span className={`service-state ${service.isActive ? 'active' : 'inactive'}`}>
                        {service.isActive ? 'Đang kinh doanh' : 'Đã ngừng'}
                      </span>
                    </div>

                    <div className="service-item-meta">
                      <span>Mã: {service.serviceCode}</span>
                      <span>Slug: {service.slug}</span>
                      <span>{service.packages.length} gói cước</span>
                    </div>

                    {service.shortDescription && (
                      <p className="service-short-description">
                        {service.shortDescription}
                      </p>
                    )}
                  </div>

                  <div className="service-item-actions">
                    <button
                      className="service-outline-button"
                      onClick={() => openEditService(service)}
                    >
                      Sửa dịch vụ
                    </button>
                    <button
                      className="service-outline-button"
                      onClick={() => void toggleService(service)}
                    >
                      {service.isActive ? 'Ngừng kinh doanh' : 'Mở kinh doanh'}
                    </button>
                  </div>
                </div>

                <div className="service-package-heading">
                  <div>
                    <strong>Gói cước</strong>
                    <small>Giá bán và thông tin từng gói</small>
                  </div>
                  <button
                    className="service-primary-button small"
                    onClick={() => openCreatePackage(service.serviceId)}
                  >
                    + Thêm gói cước
                  </button>
                </div>

                {service.packages.length === 0 ? (
                  <div className="service-no-package">
                    Dịch vụ này chưa có gói cước.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table service-package-table">
                      <thead>
                        <tr>
                          <th>Mã gói</th>
                          <th>Tên gói</th>
                          <th>Tốc độ</th>
                          <th>Giá</th>
                          <th>Chu kỳ</th>
                          <th>Trạng thái</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {service.packages.map(item => (
                          <tr key={item.servicePackageId}>
                            <td>{item.packageCode}</td>
                            <td>
                              <strong className="service-package-name">
                                {item.packageName}
                              </strong>
                              {item.contractDurationMonths && (
                                <small className="service-contract">
                                  Hợp đồng {item.contractDurationMonths} tháng
                                </small>
                              )}
                            </td>
                            <td>{item.speedDescription || '—'}</td>
                            <td className="service-price">
  {item.durationOptions?.filter(option => option.isActive).length ? (
    <div style={{ display: 'grid', gap: 5 }}>
      {item.durationOptions
        .filter(option => option.isActive)
        .sort((a, b) => a.durationMonths - b.durationMonths)
        .map(option => (
          <small key={option.servicePackageDurationOptionId}>
            {option.durationMonths} tháng: {formatPrice(option.price)}
          </small>
        ))}
    </div>
  ) : (
    formatPrice(item.price)
  )}
</td>
                            <td>{formatBillingCycle(item.billingCycle)}</td>
                            <td>
                              <span className={`service-state ${item.isActive ? 'active' : 'inactive'}`}>
                                {item.isActive ? 'Đang bán' : 'Đã ngừng'}
                              </span>
                            </td>
                            <td>
                              <div className="service-package-actions">
                                <button
                                  onClick={() => openEditPackage(service.serviceId, item)}
                                >
                                  Sửa
                                </button>
                                <button
                                  onClick={() => void togglePackage(item)}
                                >
                                  {item.isActive ? 'Ngừng bán' : 'Mở bán'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {serviceModal && (
        <div className="service-modal-backdrop">
          <form className="service-modal" onSubmit={submitService}>
            <div className="service-modal-header">
              <div>
                <span className="admin-eyebrow">DANH MỤC DỊCH VỤ</span>
                <h2>{editingServiceId ? 'Cập nhật dịch vụ' : 'Thêm dịch vụ mới'}</h2>
              </div>
              <button
                type="button"
                className="service-modal-close"
                onClick={() => setServiceModal(false)}
              >
                ×
              </button>
            </div>

            <div className="service-form-grid">
             

              <label>
                Tên dịch vụ *
                <input
                  required
                  maxLength={200}
                  value={serviceForm.serviceName}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    serviceName: event.target.value,
                  })}
                  placeholder="Ví dụ: Internet cáp quang"
                />
              </label>

              <label className="full">
                Đường dẫn Slug *
                <input
                  required
                  maxLength={200}
                  value={serviceForm.slug}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    slug: event.target.value,
                  })}
                  placeholder="internet-cap-quang"
                />
              </label>

              <label className="full">
                Mô tả ngắn
                <input
                  maxLength={500}
                  value={serviceForm.shortDescription}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    shortDescription: event.target.value,
                  })}
                />
              </label>

              <label className="full">
                Mô tả chi tiết
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={serviceForm.description}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    description: event.target.value,
                  })}
                />
              </label>

              <label className="full">
                Đường dẫn ảnh đại diện
                <input
                  maxLength={500}
                  value={serviceForm.thumbnailUrl}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    thumbnailUrl: event.target.value,
                  })}
                  placeholder="https://..."
                />
              </label>
              <label className="full">
                Tải ảnh dịch vụ (JPG, PNG, WEBP - tối đa 5 MB)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async event => {
                    const file = event.target.files?.[0]
                    if (!file || !token) return

                    setError('')
                    setSaving(true)

                    try {
                      const url = await uploadServiceImage(token, file)
                      setServiceForm(current => ({ ...current, thumbnailUrl: url }))
                      setSuccess('Tải ảnh dịch vụ thành công.')
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Không tải được ảnh dịch vụ.')
                    } finally {
                      setSaving(false)
                      event.target.value = ''
                    }
                  }}
                />
              </label>

              {serviceForm.thumbnailUrl && (
                <div className="full" style={{ marginBottom: 16 }}>
                  <span>Ảnh xem trước</span>
                  <img src={serviceForm.thumbnailUrl} alt="Ảnh dịch vụ"
                    style={{ display: 'block', width: '100%', maxWidth: 320, maxHeight: 180, objectFit: 'contain', borderRadius: 10, marginTop: 8 }} />
                </div>
              )}


              <label>
                Thứ tự hiển thị
                <input
                  type="number"
                  value={serviceForm.displayOrder}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    displayOrder: Number(event.target.value),
                  })}
                />
              </label>

              <label className="service-checkbox">
                <input
                  type="checkbox"
                  checked={serviceForm.isActive}
                  onChange={event => setServiceForm({
                    ...serviceForm,
                    isActive: event.target.checked,
                  })}
                />
                Đang kinh doanh
              </label>
            </div>

            <div className="service-modal-footer">
              <button
                type="button"
                className="service-outline-button"
                onClick={() => setServiceModal(false)}
                disabled={saving}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="service-primary-button"
                disabled={saving}
              >
                {saving ? 'Đang lưu...' : 'Lưu dịch vụ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {packageModal && (
        <div className="service-modal-backdrop">
          <form className="service-modal" onSubmit={submitPackage}>
            <div className="service-modal-header">
              <div>
                <span className="admin-eyebrow">QUẢN LÝ GÓI CƯỚC</span>
                <h2>{editingPackageId ? 'Cập nhật gói cước' : 'Thêm gói cước mới'}</h2>
              </div>
              <button
                type="button"
                className="service-modal-close"
                onClick={() => setPackageModal(false)}
              >
                ×
              </button>
            </div>

            <div className="service-form-grid">
              <label>
                Mã gói *
                <input
                  required
                  maxLength={50}
                  value={packageForm.packageCode}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    packageCode: event.target.value,
                  })}
                  placeholder="Ví dụ: NET300"
                />
              </label>

              <label>
                Tên gói *
                <input
                  required
                  maxLength={200}
                  value={packageForm.packageName}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    packageName: event.target.value,
                  })}
                  placeholder="Ví dụ: Internet 300 Mbps"
                />
              </label>

              <label>
                Chu kỳ thanh toán
                <select
                  value={packageForm.billingCycle}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    billingCycle: event.target.value,
                  })}
                >
                  <option value="Monthly">Theo tháng</option>
                  <option value="Yearly">Theo năm</option>
                  <option value="OneTime">Một lần</option>
                </select>
              </label>

              <label>
                Tốc độ / thông số
                <input
                  maxLength={200}
                  value={packageForm.speedDescription}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    speedDescription: event.target.value,
                  })}
                  placeholder="Ví dụ: Download 300 Mbps"
                />
              </label>

              <label>
                Thời hạn hợp đồng (tháng)
                <input
                  type="number"
                  min="0"
                  value={packageForm.contractDurationMonths ?? ''}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    contractDurationMonths: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })}
                  placeholder="Để trống nếu không quy định"
                />
              </label>

<div
  className="full"
  style={{
    padding: 16,
    border: '1px solid #d8e7f5',
    borderRadius: 12,
    background: '#f5faff',
    marginBottom: 8,
  }}
>
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      flexWrap: 'wrap',
      marginBottom: 8,
    }}
  >
    <div>
      <strong style={{ color: '#00549A' }}>
        Thời hạn đăng ký và giá
      </strong>
      <p style={{ margin: '5px 0 0', fontSize: 13, color: '#64748b' }}>
        Thiết lập các kỳ hạn khách hàng được phép lựa chọn và giá tương ứng.
      </p>
    </div>

    <button
      type="button"
      className="service-primary-button small"
      onClick={() => {
  setPackageForm(current => {
    const usedDurations = new Set(
      current.durationOptions.map(option => option.durationMonths),
    )

    let nextDuration = 1

    while (usedDurations.has(nextDuration)) {
      nextDuration++
    }

    return {
      ...current,
      durationOptions: [
        ...current.durationOptions,
        {
          durationMonths: nextDuration,
          price: 0,
          isActive: true,
          displayOrder: current.durationOptions.length,
        },
      ],
    }
  })
}}
    >
      + Thêm thời hạn
    </button>
  </div>

  {packageForm.durationOptions.length === 0 ? (
    <div
      style={{
        padding: 16,
        textAlign: 'center',
        color: '#64748b',
        background: '#fff',
        borderRadius: 8,
      }}
    >
      Chưa có thời hạn đăng ký. Hãy thêm ít nhất một lựa chọn.
    </div>
  ) : (
    <div style={{ display: 'grid', gap: 10 }}>
      {packageForm.durationOptions.map((option, index) => (
        <div
          key={`${index}-${option.durationMonths}`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(100px, 1fr) minmax(140px, 1.5fr) auto auto',
            alignItems: 'end',
            gap: 10,
            padding: 12,
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
          }}
        >
          <label>
            Thời hạn (tháng)
            <input
              type="number"
              min="1"
              max="120"
              step="1"
              required
              value={option.durationMonths}
              onChange={event => {
                const value = Number(event.target.value)

                setPackageForm(current => ({
                  ...current,
                  durationOptions: current.durationOptions.map((item, i) =>
                    i === index
                      ? { ...item, durationMonths: value }
                      : item,
                  ),
                }))
              }}
            />
          </label>

          <label>
            Giá thời hạn (VNĐ)
            <input
              type="number"
              min="0"
              step="1000"
              required
              value={option.price}
              onChange={event => {
                const value = Number(event.target.value)

                setPackageForm(current => ({
                  ...current,
                  durationOptions: current.durationOptions.map((item, i) =>
                    i === index
                      ? { ...item, price: value }
                      : item,
                  ),
                }))
              }}
            />
          </label>

          <label
            className="service-checkbox"
            style={{ paddingBottom: 10 }}
          >
            <input
              type="checkbox"
              checked={option.isActive}
              onChange={event => {
                const checked = event.target.checked

                setPackageForm(current => ({
                  ...current,
                  durationOptions: current.durationOptions.map((item, i) =>
                    i === index
                      ? { ...item, isActive: checked }
                      : item,
                  ),
                }))
              }}
            />
            Đang bật
          </label>

          <button
            type="button"
            className="service-outline-button"
            style={{ marginBottom: 2 }}
            onClick={() => {
              setPackageForm(current => ({
                ...current,
                durationOptions: current.durationOptions
                  .filter((_, i) => i !== index)
                  .map((item, i) => ({
                    ...item,
                    displayOrder: i,
                  })),
              }))
            }}
          >
            Xóa
          </button>
        </div>
      ))}
    </div>
  )}

  <small style={{ display: 'block', marginTop: 10, color: '#64748b' }}>
    Chỉ những thời hạn đang bật mới được hiển thị cho khách hàng và nhân viên
    khi đăng ký.
  </small>
</div>

              <label className="full">
                Mô tả gói
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={packageForm.description}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    description: event.target.value,
                  })}
                />
              </label>

                            <label className="full">
                Tải ảnh gói cước (JPG, PNG, WEBP - tối đa 5 MB)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async event => {
                    const file = event.target.files?.[0]
                    if (!file || !token) return

                    setError('')
                    setSaving(true)

                    try {
                      const url = await uploadServiceImage(token, file)
                      setPackageForm(current => ({ ...current, thumbnailUrl: url }))
                      setSuccess('Tải ảnh gói cước thành công.')
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Không tải được ảnh gói cước.')
                    } finally {
                      setSaving(false)
                      event.target.value = ''
                    }
                  }}
                />
              </label>

              {packageForm.thumbnailUrl && (
                <div className="full" style={{ marginBottom: 16 }}>
                  <span>Ảnh xem trước</span>
                  <img src={packageForm.thumbnailUrl} alt="Ảnh gói cước"
                    style={{ display: 'block', width: '100%', maxWidth: 320, maxHeight: 180, objectFit: 'contain', borderRadius: 10, marginTop: 8 }} />
                </div>
              )}
<label>
                Thứ tự hiển thị
                <input
                  type="number"
                  value={packageForm.displayOrder}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    displayOrder: Number(event.target.value),
                  })}
                />
              </label>

              <label className="service-checkbox">
                <input
                  type="checkbox"
                  checked={packageForm.isActive}
                  onChange={event => setPackageForm({
                    ...packageForm,
                    isActive: event.target.checked,
                  })}
                />
                Đang mở bán
              </label>
            </div>

            <div className="service-modal-footer">
              <button
                type="button"
                className="service-outline-button"
                onClick={() => setPackageModal(false)}
                disabled={saving}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="service-primary-button"
                disabled={saving}
              >
                {saving ? 'Đang lưu...' : 'Lưu gói cước'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminServicesPage
