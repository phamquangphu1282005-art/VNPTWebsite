
export interface ConsultationItem {
  consultationRequestId: number
  requestCode: string
  fullName: string
  phoneNumber: string
  serviceId: number | null
  servicePackageId: number | null
  durationMonths: number | null
  serviceName: string | null
  packageName: string | null

  // Gói và thời hạn cuối cùng sau khi nhân viên tư vấn
  finalServicePackageId: number | null
  finalDurationMonths: number | null
  finalPackageName: string | null

  // Nhân viên xác nhận và thời điểm thỏa thuận
  agreedByName: string | null
  agreedAt: string | null

  status: string
  adminNote: string | null
  submittedAt: string
  updatedAt: string | null
}

export interface ConsultationListResponse {
  success: boolean
  items: ConsultationItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ConsultationDetailResponse {
  success: boolean
  data: ConsultationItem
}

const API_URL = 'http://localhost:5054/api/consultations'

function headers(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error('Phiên đăng nhập hết hạn hoặc tài khoản không có quyền.')
  }

  if (!response.ok) {
    throw new Error(
      data?.message || data?.title || 'Không thể xử lý yêu cầu tư vấn.',
    )
  }

  return data as T
}

export async function getConsultations(
  token: string,
  params: { keyword?: string; status?: string; page?: number },
): Promise<ConsultationListResponse> {
  const query = new URLSearchParams()

  if (params.keyword) query.set('keyword', params.keyword)
  if (params.status) query.set('status', params.status)

  query.set('page', String(params.page ?? 1))
  query.set('pageSize', '10')

  const response = await fetch(`${API_URL}?${query}`, {
    headers: headers(token),
  })

  return handleResponse<ConsultationListResponse>(response)
}

// Lấy thông tin chi tiết một yêu cầu tư vấn.
export async function getConsultationDetail(
  token: string,
  id: number,
): Promise<ConsultationItem> {
  const response = await fetch(`${API_URL}/${id}`, {
    headers: headers(token),
  })

  const result =
    await handleResponse<ConsultationDetailResponse>(response)

  return result.data
}

export async function markConsultationContacted(
  token: string,
  id: number,
) {
  const response = await fetch(`${API_URL}/${id}/contact`, {
    method: 'PUT',
    headers: headers(token),
  })

  return handleResponse<unknown>(response)
}

export async function declineConsultation(
  token: string,
  id: number,
  note: string,
) {
  const response = await fetch(`${API_URL}/${id}/decline`, {
    method: 'PUT',
    headers: headers(token, true),
    body: JSON.stringify({ note }),
  })

  return handleResponse<unknown>(response)
}



export async function registerFromConsultation(
  token: string,
  id: number,
  servicePackageId: number | null,
  durationMonths: number | null,
) {
  const response = await fetch(`${API_URL}/${id}/register`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify({
      servicePackageId,
      durationMonths,
    }),
  })

  return handleResponse<{
    success: boolean
    message: string
    consultationRequestId: number
    registrationRequestId: number
    registrationCode: string
    registrationStatus: string
  }>(response)
}


