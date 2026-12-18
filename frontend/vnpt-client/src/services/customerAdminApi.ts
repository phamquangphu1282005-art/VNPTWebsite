export interface CustomerItem {
  customerId: number
  customerCode: string
  fullName: string
  phoneNumber: string
  email: string | null
  address: string | null
  province: string | null
  district: string | null
  ward: string | null
  isActive: boolean
  createdAt: string
  registrationCount: number
}

export interface CustomerListResponse {
  items: CustomerItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface CustomerRegistrationHistory {
  previousStatus: string | null
  newStatus: string
  note: string | null
  changedByName: string | null
  changedAt: string
}

export interface CustomerRegistration {
  registrationRequestId: number
  requestCode: string
  serviceName: string
  packageName: string | null
  packagePrice: number | null
  durationMonths: number | null
  status: string
  installationAddress: string | null
  submittedAt: string
  updatedAt: string | null
  history: CustomerRegistrationHistory[]
}

export interface CustomerDetail {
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
    isActive: boolean
    createdAt: string
    updatedAt: string | null
  }
  registrations: CustomerRegistration[]
  registrationCount: number
}

const API_URL = 'http://localhost:5054/api/admin/customers'

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error('Phiên đăng nhập hết hạn hoặc bạn không có quyền truy cập.')
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.title || 'Không thể tải dữ liệu khách hàng.')
  }

  return data as T
}

export async function getCustomers(
  token: string,
  params: {
    keyword?: string
    isActive?: string
    page?: number
    pageSize?: number
  },
): Promise<CustomerListResponse> {
  const search = new URLSearchParams()

  if (params.keyword) search.set('keyword', params.keyword)
  if (params.isActive !== undefined && params.isActive !== '') {
    search.set('isActive', params.isActive)
  }

  search.set('page', String(params.page ?? 1))
  search.set('pageSize', String(params.pageSize ?? 10))

  const response = await fetch(`${API_URL}?${search.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  return handleResponse<CustomerListResponse>(response)
}

export async function getCustomerDetail(
  token: string,
  id: number,
): Promise<CustomerDetail> {
  const response = await fetch(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  return handleResponse<CustomerDetail>(response)
}