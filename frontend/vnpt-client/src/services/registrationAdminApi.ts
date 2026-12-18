export interface RegistrationItem {
  registrationRequestId: number
  requestCode: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  serviceName: string
  packageName: string | null
  packagePrice: number | null
  durationMonths: number | null
  installationAddress: string | null
  customerNote: string | null
  status: string
  submittedAt: string
  updatedAt: string | null
}

export interface RegistrationHistoryItem {
  previousStatus: string | null
  newStatus: string
  note: string | null
  changedByName: string | null
  changedAt: string
}

export interface RegistrationDetail {
  registrationRequestId: number
  requestCode: string
  customer: {
    customerId: number
    customerCode: string
    fullName: string
    phoneNumber: string
    email: string | null
    address: string | null
    province: string | null
    district: string | null
    ward: string | null
  }
  service: {
    serviceId: number
    serviceName: string
  }
  package: {
    servicePackageId: number
    packageName: string
    price: number | null
    billingCycle: string
  } | null
  durationMonths: number | null
  installationAddress: string | null
  customerNote: string | null
  status: string
  submittedAt: string
  updatedAt: string | null
  history: RegistrationHistoryItem[]
}

export interface RegistrationStatistics {
  processedToday: number
  approvedToday: number
  completedToday: number
}

export interface RegistrationListResponse {
  items: RegistrationItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  statistics: RegistrationStatistics
}

const API_URL = 'http://localhost:5054/api/admin/registrations'

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error('Phiên đăng nhập hết hạn hoặc tài khoản không có quyền truy cập.')
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.title || 'Có lỗi xảy ra khi xử lý dữ liệu.')
  }

  return data as T
}

function authHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
}

export async function getAdminRegistrations(
  token: string,
  params: {
    keyword?: string
    status?: string
    page?: number
    pageSize?: number
  },
): Promise<RegistrationListResponse> {
  const search = new URLSearchParams()

  if (params.keyword) search.set('keyword', params.keyword)
  if (params.status) search.set('status', params.status)

  search.set('page', String(params.page ?? 1))
  search.set('pageSize', String(params.pageSize ?? 10))

  const response = await fetch(`${API_URL}?${search.toString()}`, {
    headers: authHeaders(token),
  })

  return handleResponse<RegistrationListResponse>(response)
}

export async function getAdminRegistrationDetail(
  token: string,
  id: number,
): Promise<RegistrationDetail> {
  const response = await fetch(`${API_URL}/${id}`, {
    headers: authHeaders(token),
  })

  return handleResponse<RegistrationDetail>(response)
}

export async function updateAdminRegistrationStatus(
  token: string,
  id: number,
  status: string,
  note: string,
): Promise<void> {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify({ status, note }),
  })

  await handleResponse<unknown>(response)
}