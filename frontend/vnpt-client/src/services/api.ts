export interface ServicePackageDurationOption {
  durationMonths: number
  price: number
}
export interface ServicePackage {
  servicePackageId: number
  packageCode: string
  packageName: string
  description: string | null
  thumbnailUrl: string | null
  price: number
  billingCycle: string
  speedDescription: string | null
  contractDurationMonths: number | null
  durationOptions: ServicePackageDurationOption[]
}
export interface Service {
  serviceId: number
  serviceCode: string
  serviceName: string
  slug: string
  shortDescription: string | null
  description: string | null
  thumbnailUrl: string | null
  packages: ServicePackage[]
}

const API_URL = 'http://localhost:5054/api/services'

export async function getServices(): Promise<Service[]> {
  const response = await fetch(API_URL)

  if (!response.ok) {
    throw new Error(
      `Không thể tải dữ liệu dịch vụ (${response.status})`,
    )
  }

  const data = await response.json()

  const serviceList = Array.isArray(data)
    ? data
    : Array.isArray(data.value)
      ? data.value
      : []

  return serviceList as Service[]
}

export async function getServiceBySlug(
  slug: string,
): Promise<Service> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(slug)}`)

  if (!response.ok) {
    throw new Error(
      `Không tìm thấy dịch vụ (${response.status})`,
    )
  }

  return response.json() as Promise<Service>
}

export const serviceIcons: Record<string, string> = {
  INTERNET: '🌐',
  MYTV: '📺',
  VINAPHONE: '📱',
  FIXEDPHONE: '☎️',
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('vi-VN').format(price) + 'đ'
}
