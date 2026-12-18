import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import './App.css'

import AdminConsultationsPage from './pages/admin/AdminConsultationsPage'
import AdminPostsPage from './pages/admin/AdminPostsPage'
import ManagerStaffPage from './pages/admin/ManagerStaffPage'
import MainLayout from './layouts/MainLayout'
import AdminLayout from './layouts/AdminLayout'
import StaffPortalLayout from './layouts/StaffPortalLayout'

import { AuthProvider, ProtectedRoute } from './contexts/AuthContext'
import PackageDetailPage from './pages/PackageDetailPage'
import StaffPortalPage from './pages/StaffPortalPage'
import HomePage from './pages/HomePage'
import AboutPage from './pages/AboutPage'
import ServicesPage from './pages/ServicesPage'
import ServiceDetailPage from './pages/ServiceDetailPage'

import LocationsPage from './pages/LocationsPage'
import NewsPage from './pages/NewsPage'

import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminRegistrationsPage from './pages/admin/AdminRegistrationsPage'
import CustomerManagementPage from './pages/admin/CustomerManagementPage'
import AdminServicesPage from './pages/admin/AdminServicesPage'
import AdminStaffPage from './pages/admin/AdminStaffPage'
import AdminLiveChatPage from './pages/admin/AdminLiveChatPage'
import AdminSubscriptionsPage from './pages/admin/AdminSubscriptionsPage'
import ChangePasswordPage from './pages/ChangePasswordPage'

const STAFF_ROLES = ['ADMIN', 'MANAGER', 'EMPLOYEE']
const MANAGEMENT_ROLES = ['ADMIN', 'MANAGER']

function NotFoundPage() {
  return (
    <section className="services-section">
      <div className="container message-box">
        <h2>Không tìm thấy trang</h2>
        <p>Trang bạn đang tìm kiếm không tồn tại.</p>
        <Link to="/">Quay về trang chủ →</Link>
      </div>
    </section>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/quan-tri/dang-nhap"
            element={<AdminLoginPage />}
          />

          <Route element={<ProtectedRoute allowedRoles={STAFF_ROLES} />}>
            <Route
              path="/doi-mat-khau"
              element={<ChangePasswordPage />}
            />
          </Route>

          {/* ADMIN VÀ MANAGER */}
          <Route element={<ProtectedRoute allowedRoles={MANAGEMENT_ROLES} />}>
            <Route path="/quan-tri" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />

              <Route
                path="dang-ky"
                element={<AdminRegistrationsPage />}
              />
              <Route
                path="khach-hang"
                element={<CustomerManagementPage />}
              />

              <Route
                path="thue-bao"
                element={<AdminSubscriptionsPage />}
              />

              <Route
                path="tu-van"
                element={<AdminConsultationsPage />}
              />

              <Route
                path="live-chat"
                element={<AdminLiveChatPage />}
              />

              <Route
                path="tin-tuc"
                element={<AdminPostsPage />}
              />

              <Route
                path="cai-dat/tai-khoan"
                element={<ChangePasswordPage />}
              />

              {/* ADMIN VÀ MANAGER: chỉ xem danh sách và hiệu suất */}
              <Route
                path="hieu-suat-nhan-vien"
                element={<ManagerStaffPage />}
              />

              {/* Chỉ ADMIN được chỉnh sửa tài khoản và dịch vụ */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route
                  path="dich-vu"
                  element={<AdminServicesPage />}
                />

                <Route
                  path="nhan-vien"
                  element={<AdminStaffPage />}
                />
              </Route>
            </Route>
          </Route>

          {/* EMPLOYEE */}
          <Route element={<ProtectedRoute allowedRoles={['EMPLOYEE']} />}>
            <Route path="/nhan-vien" element={<StaffPortalLayout />}>
              <Route index element={<StaffPortalPage />} />

              <Route
                path="dang-ky"
                element={<AdminRegistrationsPage />}
              />
              <Route
                path="khach-hang"
                element={<CustomerManagementPage />}
              />

              <Route
                path="thue-bao"
                element={<AdminSubscriptionsPage />}
              />

              <Route
                path="tu-van"
                element={<AdminConsultationsPage />}
              />

              <Route
                path="live-chat"
                element={<AdminLiveChatPage />}
              />

              <Route
                path="tin-tuc"
                element={<AdminPostsPage />}
              />

              <Route
                path="cai-dat/tai-khoan"
                element={<ChangePasswordPage />}
              />
            </Route>
          </Route>

          {/* WEBSITE KHÁCH HÀNG */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/gioi-thieu" element={<AboutPage />} />
            <Route path="/dich-vu" element={<ServicesPage />} />

            <Route
              path="/dich-vu/:slug/goi/:packageId"
              element={<PackageDetailPage />}
            />

            <Route
              path="/dich-vu/:slug"
              element={<ServiceDetailPage />}
            />

          
            <Route path="/diem-giao-dich" element={<LocationsPage />} />
            <Route path="/tin-tuc" element={<NewsPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App






