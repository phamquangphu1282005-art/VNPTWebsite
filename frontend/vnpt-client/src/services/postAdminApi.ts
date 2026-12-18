
export interface GalleryImage {
  postImageId?: number
  imageUrl: string
  altText?: string | null
  sortOrder: number
}

export interface AdminPost {
  postId: number
  category: string
  title: string
  slug: string
  shortDescription: string | null
  thumbnailUrl: string | null
  isFeatured: boolean
  isPublished: boolean

  // Giữ lại để tương thích dữ liệu cũ.
  approvalStatus: string

  createdAt: string
  updatedAt: string | null
  submittedAt: string | null
  reviewedAt: string | null
  reviewNote: string | null

  authorStaffAccountId: number
  lastEditedByStaffAccountId: number | null
  reviewedByStaffAccountId: number | null
  publishedByStaffAccountId: number | null

  // Thông tin người đăng và người chỉnh sửa.
  authorName?: string | null
  lastEditedByName?: string | null
  publishedByName?: string | null

  // Số lượng ảnh nội dung.
  galleryImageCount?: number
}

export interface PostHistoryItem {
  postHistoryId: number
  action: string
  description: string | null
  oldStatus: string | null
  newStatus: string | null
  createdAt: string
  staffAccountId: number
  staffName: string | null
}

export interface AdminPostDetail extends AdminPost {
  content: string
  publishedAt: string | null
  authorName: string | null
  lastEditedByName?: string | null
  publishedByName?: string | null
  galleryImages: GalleryImage[]
  history: PostHistoryItem[]
}

export interface PostListResponse {
  items: AdminPost[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface SavePostRequest {
  category: 'News' | 'Promotion'
  title: string
  slug: string
  shortDescription: string
  content: string
  thumbnailUrl: string
  isFeatured: boolean

  // Không truyền thuộc tính này khi muốn giữ nguyên ảnh cũ.
  // Truyền [] khi muốn xóa toàn bộ ảnh nội dung.
  galleryImages?: GalleryImage[]
}

export interface UploadPostImageResponse {
  url: string
}

const API_URL = 'http://localhost:5054/api/admin/posts'
const IMAGE_UPLOAD_URL =
  'http://localhost:5054/api/admin/post-images/upload'

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      'Phiên đăng nhập hết hạn hoặc tài khoản không có quyền truy cập.',
    )
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.title ||
        'Có lỗi xảy ra khi xử lý bài viết.',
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

// Lấy danh sách bài viết.
export async function getAdminPosts(
  token: string,
  params: {
    keyword?: string
    category?: string
    status?: string
    page?: number
    pageSize?: number
  } = {},
): Promise<PostListResponse> {
  const search = new URLSearchParams()

  if (params.keyword) search.set('keyword', params.keyword)
  if (params.category) search.set('category', params.category)
  if (params.status) search.set('status', params.status)

  search.set('page', String(params.page ?? 1))
  search.set('pageSize', String(params.pageSize ?? 10))

  const response = await fetch(`${API_URL}?${search.toString()}`, {
    headers: authHeaders(token),
  })

  return handleResponse<PostListResponse>(response)
}

// Lấy chi tiết bài viết, bao gồm ảnh nội dung và lịch sử.
export async function getAdminPostDetail(
  token: string,
  id: number,
): Promise<AdminPostDetail> {
  const response = await fetch(`${API_URL}/${id}`, {
    headers: authHeaders(token),
  })

  return handleResponse<AdminPostDetail>(response)
}

// Tạo bài viết.
export async function createAdminPost(
  token: string,
  data: SavePostRequest,
): Promise<{ success: boolean; message: string; postId: number }> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(data),
  })

  return handleResponse(response)
}

// Cập nhật bài viết.
export async function updateAdminPost(
  token: string,
  id: number,
  data: SavePostRequest,
): Promise<unknown> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify(data),
  })

  return handleResponse(response)
}

// Đăng bài trực tiếp, không qua bước duyệt.
export async function publishAdminPost(
  token: string,
  id: number,
): Promise<unknown> {
  const response = await fetch(`${API_URL}/${id}/publish`, {
    method: 'POST',
    headers: authHeaders(token),
  })

  return handleResponse(response)
}

// Gỡ bài viết khỏi website công khai.
export async function unpublishAdminPost(
  token: string,
  id: number,
): Promise<unknown> {
  const response = await fetch(`${API_URL}/${id}/unpublish`, {
    method: 'POST',
    headers: authHeaders(token),
  })

  return handleResponse(response)
}

// Xóa bài viết.
export async function deleteAdminPost(
  token: string,
  id: number,
): Promise<unknown> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })

  return handleResponse(response)
}

// Tải một ảnh lên máy chủ.
// Có thể gọi nhiều lần để tải nhiều ảnh.
export async function uploadPostImage(
  token: string,
  file: File,
): Promise<UploadPostImageResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(IMAGE_UPLOAD_URL, {
    method: 'POST',
    headers: authHeaders(token),
    body: formData,
  })

  return handleResponse<UploadPostImageResponse>(response)
}
