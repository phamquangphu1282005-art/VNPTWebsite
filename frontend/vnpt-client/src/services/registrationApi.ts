

export interface CreateRegistrationRequest {
  phoneNumber: string
  serviceId: number
  servicePackageId?: number | null
durationMonths?: number | null
  // Giữ tương thích với RegistrationPage cũ
  fullName?: string

}

export interface RegistrationResponse {
  success: boolean
  message: string
  registrationRequestId: number
  requestCode: string
}

const API_URL = 'http://localhost:5054/api/registrations'

export async function createRegistration(
  request: CreateRegistrationRequest,
): Promise<RegistrationResponse> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.message ?? `Đăng ký thất bại (${response.status})`,
    )
  }

  return data as RegistrationResponse
}
