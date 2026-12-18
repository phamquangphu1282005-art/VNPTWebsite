
const API_URL = 'http://localhost:5054/api/admin/services'

export interface AdminServicePackageDurationOption {
  servicePackageDurationOptionId: number
  durationMonths: number
  price: number
  isActive: boolean
  displayOrder: number
}

export interface SavePackageDurationOptionRequest {
  durationMonths: number
  price: number
  isActive: boolean
  displayOrder: number
}

export interface AdminServicePackage {
  servicePackageId: number
  serviceId: number
  packageCode: string
  packageName: string
  description: string | null
  thumbnailUrl: string | null
  price: number
  billingCycle: string
  speedDescription: string | null
  contractDurationMonths: number | null
  isActive: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string | null
  durationOptions: AdminServicePackageDurationOption[]
}

export interface AdminService {
  serviceId: number
  serviceCode: string
  serviceName: string
  slug: string
  shortDescription: string | null
  description: string | null
  thumbnailUrl: string | null
  isActive: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string | null
  packages: AdminServicePackage[]
}

export interface SaveServiceRequest {
  serviceCode: string
  serviceName: string
  slug: string
  shortDescription: string
  description: string
  thumbnailUrl: string
  isActive: boolean
  displayOrder: number
}

export interface SavePackageRequest {
  packageCode: string
  packageName: string
  description: string
  thumbnailUrl: string
  price: number
  billingCycle: string
  speedDescription: string
  contractDurationMonths: number | null
  isActive: boolean
  displayOrder: number
  durationOptions: SavePackageDurationOptionRequest[]
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error('Phiên đăng nhập hết hạn hoặc tài khoản không có quyền quản trị.')
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.title ||
      'Không thể xử lý dữ liệu. Vui lòng thử lại.',
    )
  }

  return data as T
}

function headers(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
}

export async function getAdminServices(
  token: string,
  keyword = '',
): Promise<AdminService[]> {
  const params = new URLSearchParams()

  if (keyword.trim()) {
    params.set('keyword', keyword.trim())
  }

  const response = await fetch(`${API_URL}?${params.toString()}`, {
    headers: headers(token),
  })

  return handleResponse<AdminService[]>(response)
}

export async function createAdminService(
  token: string,
  request: SaveServiceRequest,
): Promise<void> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify(request),
  })

  await handleResponse<unknown>(response)
}

export async function updateAdminService(
  token: string,
  id: number,
  request: SaveServiceRequest,
): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: headers(token, true),
    body: JSON.stringify(request),
  })

  await handleResponse<unknown>(response)
}

export async function updateAdminServiceStatus(
  token: string,
  id: number,
  isActive: boolean,
): Promise<void> {
  const response = await fetch(`${API_URL}/${id}/status`, {
    method: 'PATCH',
    headers: headers(token, true),
    body: JSON.stringify({ isActive }),
  })

  await handleResponse<unknown>(response)
}

export async function createAdminPackage(
  token: string,
  serviceId: number,
  request: SavePackageRequest,
): Promise<void> {
  const response = await fetch(`${API_URL}/${serviceId}/packages`, {
    method: 'POST',
    headers: headers(token, true),
    body: JSON.stringify(request),
  })

  await handleResponse<unknown>(response)
}

export async function updateAdminPackage(
  token: string,
  packageId: number,
  request: SavePackageRequest,
): Promise<void> {
  const response = await fetch(`${API_URL}/packages/${packageId}`, {
    method: 'PUT',
    headers: headers(token, true),
    body: JSON.stringify(request),
  })

  await handleResponse<unknown>(response)
}

export async function updateAdminPackageStatus(
  token: string,
  packageId: number,
  isActive: boolean,
): Promise<void> {
  const response = await fetch(`${API_URL}/packages/${packageId}/status`, {
    method: 'PATCH',
    headers: headers(token, true),
    body: JSON.stringify({ isActive }),
  })

  await handleResponse<unknown>(response)
}

export async function uploadServiceImage(
  token: string,
  file: File,
): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(
    'http://localhost:5054/api/admin/service-images/upload',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  )

  const result = await handleResponse<{ url: string }>(response)
  return result.url
}
