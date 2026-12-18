
export interface CreateConsultationRequest {
  fullName: string
  phoneNumber: string
  serviceId: number
  servicePackageId?: number | null
  durationMonths?: number | null
}

export interface ConsultationResponse {
  success: boolean
  message: string
  consultationRequestId?: number
  requestCode?: string
}

interface ConsultationApiResponse {
  success: boolean
  message: string
  data?: {
    consultationRequestId?: number
    requestCode?: string
  }
}

const API_URL = 'http://localhost:5054/api/consultations'

export async function createConsultation(
  request: CreateConsultationRequest,
): Promise<ConsultationResponse> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  const result = await response.json().catch(() => null) as
    | ConsultationApiResponse
    | null

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message ||
        'Không thể gửi yêu cầu tư vấn. Vui lòng thử lại.',
    )
  }

  return {
    success: true,
    message: result.message,
    consultationRequestId: result.data?.consultationRequestId,
    requestCode: result.data?.requestCode,
  }
}
