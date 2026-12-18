const API_URL = 'http://localhost:5054/api/admin/manager/staff'

export interface ManagerStaffItem {
  staffAccountId: number
  employeeId: number
  employeeCode: string
  username: string
  fullName: string
  roleCode: string
  roleName: string
  isActive: boolean
  hireDate: string
  completedTotal: number
  completedThisMonth: number
}

export interface ManagerStaffResponse {
  items: ManagerStaffItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  monthStart: string
  performanceNote: string
}

export async function getManagerStaff(
  token: string,
  params: {
    keyword?: string
    isActive?: boolean
    page?: number
    pageSize?: number
  } = {},
): Promise<ManagerStaffResponse> {
  const search = new URLSearchParams()

  if (params.keyword) {
    search.set('keyword', params.keyword)
  }

  if (params.isActive !== undefined) {
    search.set('isActive', String(params.isActive))
  }

  search.set('page', String(params.page ?? 1))
  search.set('pageSize', String(params.pageSize ?? 10))

  const response = await fetch(`${API_URL}?${search.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.title ||
      'Không thể tải danh sách nhân viên.',
    )
  }

  return data as ManagerStaffResponse
}
