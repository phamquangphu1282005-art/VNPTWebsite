
import { useEffect, useMemo, useState } from 'react'
import {
  getLocations,
  getProvinces,
  type Location,
} from '../services/locationApi'

const PAGE_SIZE = 10

function uniqueValues(values: (string | null | undefined)[]) {
  return [...new Set(
    values
      .map(value => value?.trim())
      .filter((value): value is string => Boolean(value)),
  )].sort((a, b) => a.localeCompare(b, 'vi'))
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [apiProvinces, setApiProvinces] = useState<string[]>([])
  const [province, setProvince] = useState('')
  const [ward, setWard] = useState('')
  const [keyword, setKeyword] = useState('')
  const [view, setView] = useState<'table' | 'card'>('table')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Tải dữ liệu một lần. Các lần truy cập tiếp theo dùng cache 10 phút.
  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        setLoading(true)
        setError('')

        const [locationData, provinceData] = await Promise.all([
          getLocations(),
          getProvinces().catch(() => [] as string[]),
        ])

        if (cancelled) return

        setLocations(locationData)
        setApiProvinces(provinceData)
      } catch (err) {
        console.error('Lỗi tải điểm giao dịch:', err)

        if (!cancelled) {
          setError(
            'Không thể tải danh sách điểm giao dịch. Vui lòng kiểm tra kết nối máy chủ.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [])

  // Tạo danh sách tỉnh/thành từ dữ liệu đã tải.
  const provinces = useMemo(
    () => uniqueValues([
      ...apiProvinces,
      ...locations.map(item => item.province),
    ]),
    [apiProvinces, locations],
  )

  // Tạo danh sách xã/phường ngay trên trình duyệt.
  const wards = useMemo(() => {
    if (!province) return []

    return uniqueValues(
      locations
        .filter(item => item.province?.trim() === province)
        .map(item => item.ward),
    )
  }, [locations, province])

  // Lọc dữ liệu hoàn toàn ở phía frontend.
  const filteredLocations = useMemo(() => {
    const key = keyword.trim().toLocaleLowerCase('vi')

    return locations.filter(location => {
      const matchProvince =
        !province || location.province?.trim() === province

      const matchWard =
        !ward || location.ward?.trim() === ward

      const content = [
        location.locationName,
        location.locationCode,
        location.address,
        location.province,
        location.district,
        location.ward,
        location.phoneNumber,
        location.email,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('vi')

      return (
        matchProvince &&
        matchWard &&
        (!key || content.includes(key))
      )
    })
  }, [locations, province, ward, keyword])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLocations.length / PAGE_SIZE),
  )

  const currentPage = Math.min(page, totalPages)

  const displayedLocations = filteredLocations.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const searchMaps = (location: Location) => {
    const query = [
      location.locationName,
      location.address,
      location.ward,
      location.province,
    ]
      .filter(Boolean)
      .join(', ')

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
  }

  const resetFilters = () => {
    setProvince('')
    setWard('')
    setKeyword('')
    setPage(1)
  }

  const paginationItems = useMemo(() => {
    const pages = new Set<number>([1, totalPages])

    for (
      let p = Math.max(1, currentPage - 2);
      p <= Math.min(totalPages, currentPage + 2);
      p++
    ) {
      pages.add(p)
    }

    return [...pages].sort((a, b) => a - b)
  }, [currentPage, totalPages])

  return (
    <div className="vnpt-locations">
      <style>{`
       
.vnpt-locations {
  max-width: 1320px;
  margin: 0 auto;
  padding: 28px 20px 50px;
  color: #333;
  font-family: inherit;
}

.vnpt-locations,
.vnpt-locations * {
  box-sizing: border-box;
}

.vnpt-locations h1 {
  font-size: 27px;
  font-weight: 700;
  margin: 0 0 12px;
  color: #005baa;
}

.vnpt-locations .intro {
  font-size: 15px;
  color: #667085;
  margin: 0 0 25px;
  line-height: 1.7;
}

.vnpt-locations .line {
  border: 0;
  border-top: 2px solid #e5eef6;
  margin: 0 0 14px;
}

.vnpt-locations .filters {
  display: grid;
  grid-template-columns: 1fr 1fr 1.5fr;
  gap: 12px;
  margin: 24px 0 16px;
}

.vnpt-locations select,
.vnpt-locations input {
  width: 100%;
  height: 45px;
  padding: 0 13px;
  border: 1px solid #d5e1ec;
  border-radius: 9px;
  background: #fff;
  color: #344054;
  font-size: 14px;
  min-width: 0;
  outline: none;
  transition: .2s;
}

.vnpt-locations select:focus,
.vnpt-locations input:focus {
  border-color: #005baa;
  box-shadow: 0 0 0 3px rgba(0, 91, 170, .12);
}

.vnpt-locations select:disabled {
  background: #f3f6f9;
  cursor: not-allowed;
}

.vnpt-locations button {
  cursor: pointer;
  font-family: inherit;
  transition: .2s;
}

.vnpt-locations .toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 16px 0 20px;
}

.vnpt-locations .count {
  font-size: 14px;
  color: #667085;
  font-weight: 500;
}

.vnpt-locations .toolbar-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.vnpt-locations .reset-btn {
  height: 40px;
  padding: 0 15px;
  border: 1px solid #cbdbea;
  border-radius: 8px;
  background: white;
  color: #005baa;
}

.vnpt-locations .reset-btn:hover {
  border-color: #005baa;
  background: #f0f7fd;
}

.vnpt-locations .view-switch {
  display: flex;
  border: 1px solid #d5e6f3;
  border-radius: 9px;
  padding: 3px;
  background: white;
}

.vnpt-locations .view-switch button {
  border: 0;
  background: white;
  color: #005baa;
  padding: 8px 14px;
  border-radius: 6px;
  font-weight: 600;
}

.vnpt-locations .view-switch button.active {
  background: #005baa;
  color: white;
}

.vnpt-locations .table-wrap {
  overflow-x: auto;
  border: 1px solid #e0eaf2;
  border-radius: 12px;
  background: white;
  box-shadow: 0 3px 12px rgba(0, 60, 120, .04);
}

.vnpt-locations table {
  width: 100%;
  border-collapse: collapse;
  min-width: 850px;
}

.vnpt-locations th {
  background: #eaf4fb;
  color: #005baa;
  text-align: left;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: .2px;
  padding: 15px 12px;
  white-space: nowrap;
}

.vnpt-locations td {
  padding: 15px 12px;
  border-top: 1px solid #edf1f5;
  font-size: 13px;
  line-height: 1.55;
  vertical-align: top;
  color: #344054;
}

.vnpt-locations tbody tr:hover {
  background: #f4f9fd;
}

.vnpt-locations .location-name {
  font-weight: 650;
  color: #263746;
  min-width: 180px;
}

.vnpt-locations .address {
  min-width: 230px;
}

.vnpt-locations .phone,
.vnpt-locations .map-link {
  color: #005baa;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
}

.vnpt-locations .phone:hover,
.vnpt-locations .map-link:hover {
  color: #0085ca;
  text-decoration: underline;
}

.vnpt-locations .cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
}

.vnpt-locations .location-card {
  border: 1px solid #d8eaf6;
  border-radius: 12px;
  padding: 18px;
  background: white;
  transition: border-color .2s, box-shadow .2s;
}

.vnpt-locations .location-card:hover {
  border-color: #80b9df;
  box-shadow: 0 4px 16px rgba(0, 91, 170, .09);
}

.vnpt-locations .location-card h3 {
  font-size: 16px;
  margin: 0 0 12px;
  color: #005baa;
}

.vnpt-locations .location-card p {
  font-size: 14px;
  color: #667085;
  margin: 8px 0;
  line-height: 1.5;
}

.vnpt-locations .card-bottom {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 15px;
  gap: 10px;
}

.vnpt-locations .pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 25px;
}

.vnpt-locations .pagination button {
  min-width: 36px;
  height: 36px;
  padding: 0 9px;
  border: 1px solid #d8eaf6;
  background: white;
  border-radius: 7px;
  color: #005baa;
}

.vnpt-locations .pagination button:hover:not(:disabled) {
  background: #eaf4fb;
}

.vnpt-locations .pagination button.active {
  background: #005baa;
  color: white;
  border-color: #005baa;
}

.vnpt-locations .pagination button:disabled {
  opacity: .4;
  cursor: not-allowed;
}

.vnpt-locations .pagination .ellipsis {
  color: #888;
  padding: 0 3px;
}

.vnpt-locations .empty {
  text-align: center;
  padding: 45px 15px;
  color: #667085;
  border: 1px solid #e0eaf2;
  border-radius: 12px;
  background: #fff;
}

.vnpt-locations .error {
  padding: 15px;
  background: #eaf4fb;
  color: #005baa;
  border: 1px solid #b8d9ef;
  border-radius: 8px;
}

@media(max-width: 850px) {
  .vnpt-locations .filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .vnpt-locations .cards {
    grid-template-columns: 1fr;
  }
}

@media(max-width: 520px) {
  .vnpt-locations {
    padding: 20px 12px;
  }

  .vnpt-locations h1 {
    font-size: 23px;
  }

  .vnpt-locations .filters {
    grid-template-columns: 1fr;
  }

  .vnpt-locations .toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .vnpt-locations .toolbar-actions {
    width: 100%;
    justify-content: space-between;
  }
}

      `}</style>

      <h1>Điểm giao dịch VNPT</h1>
      <hr className="line" />

      <p className="intro">
        Tra cứu địa chỉ các điểm giao dịch, cửa hàng VNPT trên toàn quốc
        theo tỉnh/thành, xã/phường và tên cửa hàng.
      </p>

      <div className="filters">
        <select
          value={province}
          onChange={event => {
            setProvince(event.target.value)
            setWard('')
            setPage(1)
          }}
        >
          <option value="">-- Tất cả tỉnh/thành phố --</option>
          {provinces.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={ward}
          disabled={!province}
          onChange={event => {
            setWard(event.target.value)
            setPage(1)
          }}
        >
          <option value="">
            {!province
              ? '-- Chọn tỉnh/thành phố trước --'
              : '-- Tất cả xã/phường --'}
          </option>

          {wards.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <input
          value={keyword}
          onChange={event => {
            setKeyword(event.target.value)
            setPage(1)
          }}
          placeholder="Tên cửa hàng, mã điểm hoặc địa chỉ..."
        />
      </div>

      <div className="toolbar">
        <span className="count">
          {loading
            ? 'Đang tải dữ liệu...'
            : `${filteredLocations.length.toLocaleString('vi-VN')} kết quả`}
        </span>

        <div className="toolbar-actions">
          <button className="reset-btn" onClick={resetFilters}>
            Xóa bộ lọc
          </button>

          <div className="view-switch">
            <button
              className={view === 'table' ? 'active' : ''}
              onClick={() => setView('table')}
            >
              Dạng bảng
            </button>
            <button
              className={view === 'card' ? 'active' : ''}
              onClick={() => setView('card')}
            >
              Dạng thẻ
            </button>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="empty">Đang tải danh sách điểm giao dịch...</div>
      ) : error ? null : filteredLocations.length === 0 ? (
        <div className="empty">
          Không tìm thấy điểm giao dịch phù hợp.
        </div>
      ) : view === 'table' ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tên điểm giao dịch</th>
                <th>Địa chỉ</th>
                <th>Tỉnh/thành, xã/phường</th>
                <th>Liên hệ</th>
                <th>Giờ mở cửa</th>
                <th>Bản đồ</th>
              </tr>
            </thead>

            <tbody>
              {displayedLocations.map(location => (
                <tr key={location.locationId}>
                  <td className="location-name">
                    {location.locationName}
                  </td>

                  <td className="address">
                    {location.address || 'Đang cập nhật'}
                  </td>

                  <td>
                    {[location.ward, location.province]
                      .filter(Boolean)
                      .join(', ') || 'Đang cập nhật'}
                  </td>

                  <td>
                    {location.phoneNumber ? (
                      <a
                        className="phone"
                        href={`tel:${location.phoneNumber}`}
                      >
                        {location.phoneNumber}
                      </a>
                    ) : (
                      'Đang cập nhật'
                    )}
                  </td>

                  <td>
                    {location.openingHours || 'Đang cập nhật'}
                  </td>

                  <td>
                    <a
                      className="map-link"
                      href={searchMaps(location)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Xem bản đồ
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="cards">
          {displayedLocations.map(location => (
            <article
              className="location-card"
              key={location.locationId}
            >
              <h3>{location.locationName}</h3>

              <p>
                <strong>Địa chỉ:</strong>{' '}
                {location.address || 'Đang cập nhật'}
              </p>

              <p>
                <strong>Tỉnh/thành:</strong>{' '}
                {location.province || 'Đang cập nhật'}
              </p>

              <p>
                <strong>Xã/phường:</strong>{' '}
                {location.ward || 'Đang cập nhật'}
              </p>

              <p>
                <strong>Liên hệ:</strong>{' '}
                {location.phoneNumber || 'Đang cập nhật'}
              </p>

              <p>
                <strong>Giờ mở cửa:</strong>{' '}
                {location.openingHours || 'Đang cập nhật'}
              </p>

              <div className="card-bottom">
                <a
                  className="map-link"
                  href={searchMaps(location)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Xem bản đồ
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="pagination">
          <button
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
            aria-label="Trang trước"
          >
            ‹
          </button>

          {paginationItems.map((p, index) => {
            const previous = paginationItems[index - 1]

            return (
              <span key={p} style={{ display: 'contents' }}>
                {previous && p - previous > 1 && (
                  <span className="ellipsis">...</span>
                )}

                <button
                  className={currentPage === p ? 'active' : ''}
                  onClick={() => setPage(p)}
                  aria-current={currentPage === p ? 'page' : undefined}
                >
                  {p}
                </button>
              </span>
            )
          })}

          <button
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
            aria-label="Trang sau"
          >
            ›
          </button>
        </div>
      )}
    </div>
  )
}
