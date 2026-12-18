
export interface DashboardData {
  generatedAt: string

  today: {
    date: string
    registrations: number
    completedRegistrations: number
    revenue: number
  }

  month: {
    date: string
    completedRegistrations: number
    revenue: number
  }

  summary: {
    totalRegistrations: number
    pendingRegistrations: number
    completedRegistrations: number
    rejectedRegistrations: number
    activeServices: number
    activePackages: number
    activeStaffAccounts: number
  }

  revenueByPackage: {
    packageId: number | null
    packageName: string
    registrationCount: number
    revenue: number
  }[]

  revenueByEmployee: {
    employeeName: string
    registrationCount: number
    revenue: number
  }[]

  statusStatistics: {
    status: string
    count: number
  }[]

  topServices: {
    serviceId: number
    serviceName: string
    registrationCount: number
  }[]

  recentRegistrations: {
    registrationRequestId: number
    requestCode: string
    customerName: string
    customerPhone: string
    serviceName: string
    packageName: string | null
    status: string
    submittedAt: string
  }[]
}

const API_URL = 'http://localhost:5054/api/admin/dashboard'

export async function getAdminDashboard(
  token: string,
): Promise<DashboardData> {
  const response = await fetch(API_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401 || response.status === 403) {
    throw new Error('Phiên đăng nhập hết hạn hoặc bạn không có quyền truy cập.')
  }

  if (!response.ok) {
    throw new Error('Không thể tải dữ liệu tổng quan.')
  }

  return response.json() as Promise<DashboardData>
}
