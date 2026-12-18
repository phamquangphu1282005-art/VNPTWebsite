
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './StaffPortalPage.css'

type WorkItem = {
  title: string
  description: string
  icon: string
  category: string
  path?: string
}

type RoleInfo = {
  title: string
  description: string
  items: WorkItem[]
}

const roleInfo: Record<string, RoleInfo> = {
  MANAGER: {
    title: 'Quản lý',
    description:
      'Theo dõi hoạt động kinh doanh, quản lý nhân sự và điều phối công việc.',
    items: [
      {
        title: 'Theo dõi đăng ký',
        description: 'Theo dõi danh sách đăng ký dịch vụ và tình trạng xử lý.',
        path: '/quan-ly/dang-ky',
        icon: '▤',
        category: 'Đăng ký và khách hàng',
      },
      {
        title: 'Quản lý khách hàng',
        description: 'Theo dõi thông tin và tình hình sử dụng dịch vụ của khách hàng.',
        icon: '♙',
        category: 'Đăng ký và khách hàng',
      },
      {
        title: 'Theo dõi dịch vụ',
        description: 'Kiểm tra danh sách dịch vụ đang kinh doanh.',
        icon: '◇',
        category: 'Sản phẩm dịch vụ',
      },
      {
        title: 'Theo dõi gói cước',
        description: 'Kiểm tra thông tin gói cước phục vụ công tác giám sát.',
        icon: '▣',
        category: 'Sản phẩm dịch vụ',
      },
      {
        title: 'Tin tức và khuyến mãi',
        description: 'Theo dõi nội dung tin tức và chương trình khuyến mãi.',
        icon: '▧',
        category: 'Sản phẩm dịch vụ',
      },
      {
        title: 'Theo dõi nhân sự',
        description: 'Theo dõi nhân viên và tình hình phân công công việc.',
        icon: '♧',
        category: 'Điều hành',
      },
      {
        title: 'Điều phối công việc',
        description: 'Theo dõi và điều phối các yêu cầu công việc.',
        icon: '⇄',
        category: 'Điều hành',
      },
      {
        title: 'Báo cáo hoạt động',
        description: 'Theo dõi kết quả hoạt động và các chỉ số kinh doanh.',
        icon: '▥',
        category: 'Điều hành',
      },
    ],
  },

  EMPLOYEE: {
    title: 'Nhân viên kinh doanh',
    description:
      'Tiếp nhận đăng ký, chăm sóc khách hàng và tư vấn các dịch vụ VNPT.',
    items: [
      {
        title: 'Tiếp nhận đăng ký',
        description: 'Tiếp nhận yêu cầu đăng ký mới và kiểm tra thông tin khách hàng.',
        path: '/nhan-vien/dang-ky',
        icon: '▤',
        category: 'Khách hàng',
      },
      {
        title: 'Quản lý khách hàng',
        description: 'Tra cứu thông tin và theo dõi lịch sử khách hàng.',
        icon: '♙',
        category: 'Khách hàng',
      },
      {
        title: 'Chăm sóc khách hàng',
        description: 'Theo dõi yêu cầu hỗ trợ và lịch sử chăm sóc khách hàng.',
        icon: '♡',
        category: 'Khách hàng',
      },
      {
        title: 'Tư vấn dịch vụ',
        description: 'Tra cứu thông tin dịch vụ để tư vấn khách hàng.',
        icon: '◇',
        category: 'Tư vấn',
      },
      {
        title: 'Tra cứu gói cước',
        description: 'Xem thông tin, giá và nội dung các gói cước.',
        icon: '▣',
        category: 'Tư vấn',
      },
      {
        title: 'Tin tức và khuyến mãi',
        description: 'Xem chương trình ưu đãi và thông tin mới nhất.',
        icon: '▧',
        category: 'Tư vấn',
      },
      {
        title: 'Theo dõi tiến độ đăng ký',
        description: 'Kiểm tra tình trạng xử lý yêu cầu đăng ký.',
        path: '/nhan-vien/dang-ky',
        icon: '◷',
        category: 'Công việc',
      },
    ],
  },

  TECHNICIAN: {
    title: 'Kỹ thuật viên',
    description:
      'Tiếp nhận công việc được phân công, thực hiện lắp đặt và cập nhật kết quả kỹ thuật.',
    items: [
      {
        title: 'Công việc được giao',
        description: 'Xem danh sách yêu cầu lắp đặt và xử lý được phân công.',
        icon: '▤',
        category: 'Công việc kỹ thuật',
      },
      {
        title: 'Lịch lắp đặt',
        description: 'Theo dõi lịch làm việc và lịch hẹn với khách hàng.',
        icon: '◷',
        category: 'Công việc kỹ thuật',
      },
      {
        title: 'Thông tin khách hàng',
        description: 'Xem thông tin liên hệ và địa chỉ thực hiện công việc.',
        icon: '♙',
        category: 'Công việc kỹ thuật',
      },
      {
        title: 'Tra cứu dịch vụ và gói cước',
        description: 'Xem thông tin dịch vụ và gói cước liên quan.',
        icon: '◇',
        category: 'Thông tin dịch vụ',
      },
      {
        title: 'Cập nhật tiến độ',
        description: 'Cập nhật trạng thái thực hiện công việc được giao.',
        icon: '⇄',
        category: 'Kết quả công việc',
      },
      {
        title: 'Kết quả kỹ thuật',
        description: 'Ghi nhận kết quả lắp đặt và thông tin hoàn thành.',
        icon: '✓',
        category: 'Kết quả công việc',
      },
      {
        title: 'Lịch sử công việc',
        description: 'Tra cứu các công việc đã thực hiện và kết quả xử lý.',
        icon: '▥',
        category: 'Kết quả công việc',
      },
    ],
  },
}

function StaffPortalPage() {
  const { staff } = useAuth()

  const roleCode = staff?.roleCode ?? ''
  const info = roleInfo[roleCode]

  if (!info) {
    return (
      <div className="admin-error-panel">
        <h2>Không xác định được vai trò tài khoản</h2>
        <p>
          Vui lòng đăng xuất và đăng nhập lại hoặc liên hệ quản trị viên.
        </p>
      </div>
    )
  }

  const groupedItems = info.items.reduce<Record<string, WorkItem[]>>(
    (groups, item) => {
      if (!groups[item.category]) {
        groups[item.category] = []
      }

      groups[item.category].push(item)
      return groups
    },
    {},
  )

  return (
    <div className="admin-dashboard staff-dashboard">
      <section className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">HỆ THỐNG LÀM VIỆC VNPT</span>
          <h1>Xin chào, {staff?.fullName || 'nhân viên'}!</h1>
          <p>{info.description}</p>
        </div>

        <div className="admin-date-chip">
          {info.title}
        </div>
      </section>

      <section className="admin-panel staff-profile-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Thông tin tài khoản</h2>
            <p>Thông tin nhân viên đang đăng nhập hệ thống.</p>
          </div>

          <span className="staff-account-status">
            <span className="admin-online-dot" />
            Đang hoạt động
          </span>
        </div>

        <div className="staff-profile-grid">
          <div className="staff-profile-item">
            <span>Họ và tên</span>
            <strong>{staff?.fullName || 'Chưa cập nhật'}</strong>
          </div>

          <div className="staff-profile-item">
            <span>Tên đăng nhập</span>
            <strong>{staff?.username || 'Chưa cập nhật'}</strong>
          </div>

          <div className="staff-profile-item">
            <span>Chức vụ</span>
            <strong>{info.title}</strong>
          </div>

          <div className="staff-profile-item">
            <span>Email</span>
            <strong>{staff?.email || 'Chưa cập nhật'}</strong>
          </div>
        </div>
      </section>

      <section className="staff-work-section">
        <div className="admin-panel-heading staff-work-heading">
          <div>
            <h2>Khu vực công việc</h2>
            <p>
              Các chức năng được phân quyền dành cho {info.title.toLowerCase()}.
            </p>
          </div>

          <span className="admin-status-badge">
            {info.items.length} chức năng
          </span>
        </div>

        {Object.entries(groupedItems).map(([category, items]) => (
          <section className="staff-work-group" key={category}>
            <h3>{category}</h3>

            <div className="staff-work-grid">
              {items.map((item) => (
                <article className="staff-work-card" key={item.title}>
                  <div className="staff-work-card-top">
                    <div className="staff-work-icon">{item.icon}</div>
                    <span className="staff-work-status">
                      {item.path ? 'Đã triển khai' : 'Chưa triển khai'}
                    </span>
                  </div>

                  <h4>{item.title}</h4>
                  <p>{item.description}</p>

                  <div className="staff-work-card-footer">
                    {item.path ? (
                      <Link to={item.path}>Mở chức năng →</Link>
                    ) : (
                      <>
                        <span>Chức năng nội bộ</span>
                        <span aria-hidden="true">→</span>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </section>
    </div>
  )
}

export default StaffPortalPage
