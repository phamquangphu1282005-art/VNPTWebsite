export interface SubscriptionContact {
  subscriptionContactHistoryId: number
  contactedByName: string
  contactedAt: string
  result: string
  note: string | null
  followUpAt: string | null
  createdAt?: string
}

export interface SubscriptionItem {
  subscriptionId: number
  registrationRequestId: number
  requestCode: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  serviceName: string
  packageName: string | null
  startAt: string
  expiresAt: string
  durationMonths: number
  durationDays: number
  priceSnapshot: number
  status: string
  assignedEmployeeName: string | null
  latestContact: {
    contactedByName: string
    contactedAt: string
    result: string
    note: string | null
    followUpAt: string | null
  } | null
}

export interface SubscriptionListResponse {
  items: SubscriptionItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ExpiringSubscriptionsResponse {
  alertDays: number
  totalCount: number
  items: SubscriptionItem[]
}

const API_URL = 'http://localhost:5054/api/admin/subscriptions'

function authHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error('Phiên đăng nhập hết hạn hoặc tài khoản không có quyền truy cập.')
  }

  if (!response.ok) {
    throw new Error(
      data?.message || data?.title || 'Không thể xử lý dữ liệu thuê bao.',
    )
  }

  return data as T
}

export async function getSubscriptions(
  token: string,
  params: {
    keyword?: string
    status?: string
    page?: number
    pageSize?: number
  },
): Promise<SubscriptionListResponse> {
  const query = new URLSearchParams()

  if (params.keyword) query.set('keyword', params.keyword)
  if (params.status) query.set('status', params.status)

  query.set('page', String(params.page ?? 1))
  query.set('pageSize', String(params.pageSize ?? 10))

  const response = await fetch(`${API_URL}?${query.toString()}`, {
    headers: authHeaders(token),
  })

  return handleResponse<SubscriptionListResponse>(response)
}

export async function getExpiringSubscriptions(
  token: string,
): Promise<ExpiringSubscriptionsResponse> {
  const response = await fetch(`${API_URL}/expiring`, {
    headers: authHeaders(token),
  })

  return handleResponse<ExpiringSubscriptionsResponse>(response)
}

export async function getSubscriptionContacts(
  token: string,
  subscriptionId: number,
): Promise<SubscriptionContact[]> {
  const response = await fetch(
    `${API_URL}/${subscriptionId}/contacts`,
    { headers: authHeaders(token) },
  )

  return handleResponse<SubscriptionContact[]>(response)
}

export async function addSubscriptionContact(
  token: string,
  subscriptionId: number,
  data: {
    result: string
    note: string | null
    followUpAt: string | null
  },
): Promise<unknown> {
  const response = await fetch(
    `${API_URL}/${subscriptionId}/contacts`,
    {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(data),
    },
  )

  return handleResponse<unknown>(response)
}
