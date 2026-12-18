
const API_URL = 'http://localhost:5054/api/admin/staff'

export interface StaffRole {
  roleId: number
  roleCode: string
  roleName: string
  description: string | null
}

export interface StaffItem {
  staffAccountId: number
  username: string
  fullName: string
  email: string
  phoneNumber: string
  roleId: number
  roleCode: string
  roleName: string
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
  lastLoginAt: string | null
  employeeId: number | null
  employeeCode: string | null
  employeeAddress: string | null
  hireDate: string | null
}

export interface StaffDetail {
  staffAccountId: number
  username: string
  fullName: string
  email: string
  phoneNumber: string
  roleId: number
  roleCode: string
  roleName: string
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
  updatedAt: string | null
  lastLoginAt: string | null
  employee: {
    employeeId: number
    employeeCode: string
    address: string | null
    hireDate: string
    isActive: boolean
  } | null
}

export interface StaffListResponse {
  items: StaffItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface SaveStaffRequest {
  username: string
  fullName: string
  email: string
  phoneNumber: string
  address: string
  roleId: number
  hireDate: string
}

export interface TemporaryPasswordResponse {
  success: boolean
  message: string
  username: string
  temporaryPassword: string
  mustChangePassword: boolean
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      'Phiên đăng nhập hết hạn hoặc tài khoản không có quyền quản lý nhân viên.',
    )
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.title ||
      'Có lỗi xảy ra khi xử lý dữ liệu nhân viên.',
    )
  }

  return data as T
}

function authHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
}

export async function getStaffRoles(token: string): Promise<StaffRole[]> {
  const response = await fetch(`${API_URL}/roles`, {
    headers: authHeaders(token),
  })

  return handleResponse<StaffRole[]>(response)
}

export async function getAdminStaff(
  token: string,
  params: {
    keyword?: string
    roleCode?: string
    isActive?: string
    page?: number
    pageSize?: number
  },
): Promise<StaffListResponse> {
  const search = new URLSearchParams()

  if (params.keyword) search.set('keyword', params.keyword)
  if (params.roleCode) search.set('roleCode', params.roleCode)

  if (params.isActive !== undefined && params.isActive !== '') {
    search.set('isActive', params.isActive)
  }

  search.set('page', String(params.page ?? 1))
  search.set('pageSize', String(params.pageSize ?? 10))

  const response = await fetch(`${API_URL}?${search.toString()}`, {
    headers: authHeaders(token),
  })

  return handleResponse<StaffListResponse>(response)
}

export async function getAdminStaffDetail(
  token: string,
  id: number,
): Promise<StaffDetail> {
  const response = await fetch(`${API_URL}/${id}`, {
    headers: authHeaders(token),
  })

  return handleResponse<StaffDetail>(response)
}

export async function createAdminStaff(
  token: string,
  request: SaveStaffRequest,
): Promise<TemporaryPasswordResponse & {
  staffAccountId: number
  employeeCode: string
}> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(request),
  })

  return handleResponse(response)
}

export async function updateAdminStaff(
  token: string,
  id: number,
  request: SaveStaffRequest,
): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify(request),
  })

  await handleResponse<unknown>(response)
}

export async function updateAdminStaffStatus(
  token: string,
  id: number,
  isActive: boolean,
): Promise<void> {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify({ isActive }),
  })

  await handleResponse<unknown>(response)
}

export async function resetAdminStaffPassword(
  token: string,
  id: number,
): Promise<TemporaryPasswordResponse> {
  const response = await fetch(`${API_URL}/${id}/reset-password`, {
    method: 'POST',
    headers: authHeaders(token),
  })

  return handleResponse<TemporaryPasswordResponse>(response)
}
