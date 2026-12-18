
export interface Location {
  locationId: number
  locationCode: string
  locationName: string
  province: string
  district: string | null
  ward: string | null
  address: string
  phoneNumber: string | null
  email: string | null
  openingHours: string | null
  latitude: number | null
  longitude: number | null
}

export interface LocationFilters {
  keyword?: string
  province?: string
  district?: string
  ward?: string
}

interface LocationApiResponse {
  items: Location[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

const API_URL = 'http://localhost:5054/api/locations'
const PROVINCES_API_URL = `${API_URL}/provinces`
const WARDS_API_URL = `${API_URL}/wards`

const CACHE_TIME = 10 * 60 * 1000
const CACHE_PREFIX = 'vnpt_locations_'
const ALL_LOCATIONS_KEY = 'all_locations'

const memoryCache = new Map<
  string,
  { data: unknown; expiresAt: number }
>()

const pendingRequests = new Map<string, Promise<unknown>>()

function readCache<T>(key: string): T | null {
  const memory = memoryCache.get(key)

  if (memory && memory.expiresAt > Date.now()) {
    return memory.data as T
  }

  if (memory) memoryCache.delete(key)

  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key)

    if (!raw) return null

    const cached = JSON.parse(raw) as {
      data: T
      expiresAt: number
    }

    if (cached.expiresAt <= Date.now()) {
      sessionStorage.removeItem(CACHE_PREFIX + key)
      return null
    }

    memoryCache.set(key, cached)
    return cached.data
  } catch {
    return null
  }
}

function saveCache<T>(key: string, data: T): void {
  const cached = {
    data,
    expiresAt: Date.now() + CACHE_TIME,
  }

  memoryCache.set(key, cached)

  try {
    sessionStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify(cached),
    )
  } catch {
    // Tiếp tục sử dụng cache trong bộ nhớ nếu sessionStorage đầy.
  }
}

async function cachedFetch<T>(
  key: string,
  url: string,
  errorMessage: string,
): Promise<T> {
  const cached = readCache<T>(key)

  if (cached !== null) return cached

  const pending = pendingRequests.get(key)

  if (pending) return pending as Promise<T>

  const request = (async () => {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`${errorMessage} (${response.status})`)
    }

    const data = (await response.json()) as T
    saveCache(key, data)

    return data
  })()

  pendingRequests.set(key, request)

  try {
    return await request
  } finally {
    pendingRequests.delete(key)
  }
}

// Tải toàn bộ 4.825 điểm giao dịch một lần.
export async function getLocations(
  _filters: LocationFilters = {},
): Promise<Location[]> {
  const url = `${API_URL}?page=1&pageSize=5000`

  const data = await cachedFetch<LocationApiResponse>(
    ALL_LOCATIONS_KEY,
    url,
    'Không thể tải danh sách điểm giao dịch',
  )

  if (!data || !Array.isArray(data.items)) {
    throw new Error('Dữ liệu điểm giao dịch không hợp lệ.')
  }

  if (
    typeof data.totalCount === 'number' &&
    data.items.length < data.totalCount
  ) {
    throw new Error(
      `Dữ liệu chưa đầy đủ: ${data.items.length}/${data.totalCount} điểm giao dịch.`,
    )
  }

  return data.items
}

// Lấy danh sách tỉnh/thành phố.
export async function getProvinces(): Promise<string[]> {
  const data = await cachedFetch<unknown>(
    'provinces',
    PROVINCES_API_URL,
    'Không thể tải danh mục tỉnh/thành phố',
  )

  if (!Array.isArray(data)) {
    throw new Error('Dữ liệu tỉnh/thành phố không hợp lệ.')
  }

  return data as string[]
}

// Lấy danh sách xã/phường theo tỉnh/thành phố.
export async function getWards(province: string): Promise<string[]> {
  if (!province.trim()) return []

  const params = new URLSearchParams()
  params.set('province', province.trim())

  const url = `${WARDS_API_URL}?${params.toString()}`

  const data = await cachedFetch<unknown>(
    `wards_${province.trim()}`,
    url,
    'Không thể tải danh sách xã/phường',
  )

  if (!Array.isArray(data)) {
    throw new Error('Dữ liệu xã/phường không hợp lệ.')
  }

  return data as string[]
}
