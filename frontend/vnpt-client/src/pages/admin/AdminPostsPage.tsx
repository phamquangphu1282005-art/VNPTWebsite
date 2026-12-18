
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  getAdminPosts,
  getAdminPostDetail,
  createAdminPost,
  updateAdminPost,
  publishAdminPost,
  unpublishAdminPost,
  deleteAdminPost,
  uploadPostImage,
  type AdminPost,
  type AdminPostDetail,
  type SavePostRequest,
  type GalleryImage,
} from '../../services/postAdminApi'
import './AdminPostsPage.css'

const PAGE_SIZE = 10

const STATUS_LABELS: Record<string, string> = {
  Draft: 'Bản nháp',
  Published: 'Đã xuất bản',
}

const ACTION_LABELS: Record<string, string> = {
  Created: 'Tạo bài viết',
  Updated: 'Cập nhật bài viết',
  Published: 'Xuất bản',
  Unpublished: 'Ẩn bài viết',
  Deleted: 'Xóa bài viết',
}

const EMPTY_FORM: SavePostRequest = {
  category: 'News',
  title: '',
  slug: '',
  shortDescription: '',
  content: '',
  thumbnailUrl: '',
  isFeatured: false,
  galleryImages: [],
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleString('vi-VN')
}

function makeSlug(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function getPostStatus(post: AdminPost) {
  return post.isPublished ? 'Published' : 'Draft'
}

export default function AdminPostsPage() {
  const { staff, token } = useAuth()

  const role = staff?.roleCode ?? ''
  const isAdmin = role === 'ADMIN'
  const canManageAll = Boolean(staff)

  const [posts, setPosts] = useState<AdminPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  const [showEditor, setShowEditor] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<SavePostRequest>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [detail, setDetail] = useState<AdminPostDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const loadPosts = useCallback(async () => {
    if (!token) return

    setLoading(true)
    setError('')

    try {
      const result = await getAdminPosts(token, {
        keyword,
        category,
        status,
        page,
        pageSize: PAGE_SIZE,
      })

      setPosts(result.items ?? [])
      setTotalCount(result.totalCount ?? 0)
      setTotalPages(Math.max(1, result.totalPages ?? 1))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách bài viết.',
      )
    } finally {
      setLoading(false)
    }
  }, [token, keyword, category, status, page])

  useEffect(() => {
    void loadPosts()
  }, [loadPosts])

  function openCreate() {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      galleryImages: [],
    })
    setError('')
    setSuccess('')
    setShowEditor(true)
  }

  async function openEdit(post: AdminPost) {
    if (!token) return

    setError('')

    try {
      const result = await getAdminPostDetail(token, post.postId)

      setEditingId(post.postId)
      setForm({
        category: result.category === 'Promotion' ? 'Promotion' : 'News',
        title: result.title,
        slug: result.slug,
        shortDescription: result.shortDescription ?? '',
        content: result.content,
        thumbnailUrl: result.thumbnailUrl ?? '',
        isFeatured: result.isFeatured,
        galleryImages: (result.galleryImages ?? [])
          .map((image) => ({ ...image }))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      })

      setSuccess('')
      setShowEditor(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải nội dung bài viết.',
      )
    }
  }

  async function openDetail(postId: number) {
    if (!token) return

    setLoadingDetail(true)
    setDetail(null)

    try {
      const result = await getAdminPostDetail(token, postId)
      setDetail(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải chi tiết bài viết.',
      )
    } finally {
      setLoadingDetail(false)
    }
  }

  function updateField<K extends keyof SavePostRequest>(
    field: K,
    value: SavePostRequest[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  async function uploadThumbnail(file?: File) {
    if (!file || !token) return

    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh không được vượt quá 5 MB.')
      return
    }

    setUploading(true)
    setError('')
    setSuccess('')

    try {
      const result = await uploadPostImage(token, file)
      updateField('thumbnailUrl', result.url)
      setSuccess('Tải ảnh bìa thành công.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải ảnh bìa.')
    } finally {
      setUploading(false)
    }
  }

  async function uploadGalleryImages(files: FileList | null) {
    if (!files || !token || files.length === 0) return

    const selectedFiles = Array.from(files)

    const invalidFile = selectedFiles.find(
      (file) =>
        file.size > 5 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
    )

    if (invalidFile) {
      setError(
        `Ảnh "${invalidFile.name}" không hợp lệ. Chỉ nhận JPG, PNG, WEBP tối đa 5 MB.`,
      )
      return
    }

    const currentImages = form.galleryImages ?? []

    if (currentImages.length + selectedFiles.length > 30) {
      setError('Mỗi bài viết chỉ được có tối đa 30 ảnh nội dung.')
      return
    }

    setUploading(true)
    setError('')
    setSuccess('')

    try {
      const uploadedImages: GalleryImage[] = []

      for (const file of selectedFiles) {
        const result = await uploadPostImage(token, file)

        uploadedImages.push({
          imageUrl: result.url,
          altText: file.name.replace(/\.[^.]+$/, ''),
          sortOrder: currentImages.length + uploadedImages.length,
        })
      }

      setForm((current) => ({
        ...current,
        galleryImages: [
          ...(current.galleryImages ?? []),
          ...uploadedImages,
        ],
      }))

      setSuccess(`Đã tải lên ${uploadedImages.length} ảnh nội dung.`)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải ảnh nội dung lên.',
      )
    } finally {
      setUploading(false)
    }
  }

  function removeGalleryImage(index: number) {
    setForm((current) => ({
      ...current,
      galleryImages: (current.galleryImages ?? [])
        .filter((_, imageIndex) => imageIndex !== index)
        .map((image, imageIndex) => ({
          ...image,
          sortOrder: imageIndex,
        })),
    }))
  }

  function moveGalleryImage(index: number, direction: -1 | 1) {
    setForm((current) => {
      const images = [...(current.galleryImages ?? [])]
      const targetIndex = index + direction

      if (targetIndex < 0 || targetIndex >= images.length) {
        return current
      }

      ;[images[index], images[targetIndex]] = [
        images[targetIndex],
        images[index],
      ]

      return {
        ...current,
        galleryImages: images.map((image, imageIndex) => ({
          ...image,
          sortOrder: imageIndex,
        })),
      }
    })
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!token) return

    if (!form.title.trim() || !form.content.trim()) {
      setError('Vui lòng nhập tiêu đề và nội dung bài viết.')
      return
    }

    if (!form.thumbnailUrl.trim()) {
      setError('Vui lòng tải lên ảnh bìa cho bài viết.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const payload: SavePostRequest = {
      ...form,
      title: form.title.trim(),
      slug: form.slug.trim() || makeSlug(form.title),
      shortDescription: form.shortDescription.trim(),
      content: form.content.trim(),
      galleryImages: (form.galleryImages ?? []).map((image, index) => ({
        ...image,
        sortOrder: index,
      })),
    }

    try {
      if (editingId) {
        await updateAdminPost(token, editingId, payload)
        setSuccess('Cập nhật bài viết thành công.')
      } else {
        await createAdminPost(token, payload)
        setSuccess('Tạo bài viết thành công. Bài viết đang ở trạng thái bản nháp.')
      }

      setShowEditor(false)
      await loadPosts()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể lưu bài viết.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handlePublish(post: AdminPost) {
    if (!token) return

    if (!window.confirm(`Xuất bản bài viết "${post.title}"?`)) return

    try {
      await publishAdminPost(token, post.postId)
      setSuccess('Xuất bản bài viết thành công.')
      await loadPosts()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể xuất bản bài viết.',
      )
    }
  }

  async function handleUnpublish(post: AdminPost) {
    if (
      !token ||
      !window.confirm(`Bạn muốn gỡ bài viết "${post.title}" khỏi website?`)
    ) {
      return
    }

    try {
      await unpublishAdminPost(token, post.postId)
      setSuccess('Đã gỡ bài viết khỏi website.')
      await loadPosts()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể gỡ bài viết.',
      )
    }
  }

  async function handleDelete(post: AdminPost) {
    if (!token || !window.confirm(`Xóa bài viết "${post.title}"?`)) return

    try {
      await deleteAdminPost(token, post.postId)
      setSuccess('Đã xóa bài viết.')
      await loadPosts()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể xóa bài viết.',
      )
    }
  }

  function canEdit(_post: AdminPost) {
    return canManageAll
  }

  function canPublish(_post: AdminPost) {
    return canManageAll
  }

  function renderActions(post: AdminPost) {
    return (
      <div className="post-actions">
        <button
          className="post-btn post-btn-light"
          onClick={() => void openDetail(post.postId)}
        >
          Chi tiết
        </button>

        {canEdit(post) && (
          <button
            className="post-btn post-btn-light"
            onClick={() => void openEdit(post)}
          >
            Sửa
          </button>
        )}

        {canPublish(post) && !post.isPublished && (
          <button
            className="post-btn post-btn-primary"
            onClick={() => void handlePublish(post)}
          >
            Xuất bản
          </button>
        )}

        {canPublish(post) && post.isPublished && (
          <button
            className="post-btn post-btn-light"
            onClick={() => void handleUnpublish(post)}
          >
            Gỡ bài
          </button>
        )}

        {isAdmin && (
          <button
            className="post-btn post-btn-danger"
            onClick={() => void handleDelete(post)}
          >
            Xóa
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="admin-posts-page">
      <div className="admin-page-heading">
        <div>
          <span className="post-eyebrow">QUẢN TRỊ NỘI DUNG</span>
          <h1>Tin tức & khuyến mãi</h1>
          <p>Quản lý, đăng tải tin tức và chương trình khuyến mãi.</p>
        </div>

        <button
          className="post-btn post-btn-primary post-create-button"
          onClick={openCreate}
        >
          + Tạo bài viết
        </button>
      </div>

      {error && (
        <div className="post-alert post-alert-error">
          {error}
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      {success && (
        <div className="post-alert post-alert-success">
          {success}
          <button onClick={() => setSuccess('')}>×</button>
        </div>
      )}

      <div className="post-summary">
        <div className="post-summary-card">
          <span>Tổng bài viết</span>
          <strong>{totalCount}</strong>
        </div>
        <div className="post-summary-card">
          <span>Trang hiện tại</span>
          <strong>{page}/{totalPages}</strong>
        </div>
      </div>

      <section className="post-panel">
        <div className="post-toolbar">
          <input
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value)
              setPage(1)
            }}
            placeholder="Tìm theo tiêu đề bài viết..."
          />

          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Tất cả danh mục</option>
            <option value="News">Tin tức</option>
            <option value="Promotion">Khuyến mãi</option>
          </select>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Draft">Bản nháp</option>
            <option value="Published">Đã xuất bản</option>
          </select>

          <button
            className="post-btn post-btn-light"
            onClick={() => void loadPosts()}
          >
            Làm mới
          </button>
        </div>

        {loading ? (
          <div className="post-loading">Đang tải danh sách bài viết...</div>
        ) : posts.length === 0 ? (
          <div className="post-empty">
            <strong>Chưa có bài viết nào</strong>
            <p>Tạo bài viết mới để bắt đầu quản lý nội dung.</p>
          </div>
        ) : (
          <div className="post-table-wrap">
            <table className="post-table">
              <thead>
                <tr>
                  <th>Bài viết</th>
                  <th>Danh mục</th>
                  <th>Người đăng</th>
                  <th>Người chỉnh sửa</th>
                  <th>Trạng thái</th>
                  <th>Ngày tạo</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {posts.map((post) => (
                  <tr key={post.postId}>
                    <td className="post-title-cell">
                      {post.thumbnailUrl && (
                        <img src={post.thumbnailUrl} alt="" />
                      )}
                      <div>
                        <strong>{post.title}</strong>
                        {post.isFeatured && <small>Nổi bật</small>}
                        {typeof post.galleryImageCount === 'number' && (
                          <small>{post.galleryImageCount} ảnh nội dung</small>
                        )}
                      </div>
                    </td>

                    <td>
                      {post.category === 'Promotion' ? 'Khuyến mãi' : 'Tin tức'}
                    </td>

                    <td>{post.authorName ?? '—'}</td>
                    <td>{post.lastEditedByName ?? '—'}</td>

                    <td>
                      <span
                        className={`post-status post-status-${getPostStatus(post).toLowerCase()}`}
                      >
                        {STATUS_LABELS[getPostStatus(post)]}
                      </span>
                    </td>

                    <td>{formatDate(post.createdAt)}</td>
                    <td>{renderActions(post)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="post-pagination">
          <span>
            Trang {page} / {totalPages} · {totalCount} bài viết
          </span>

          <div>
            <button
              className="post-btn post-btn-light"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Trước
            </button>

            <button
              className="post-btn post-btn-light"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
            >
              Sau
            </button>
          </div>
        </div>
      </section>

      {showEditor && (
        <div
          className="post-modal-backdrop"
          onClick={() => !saving && !uploading && setShowEditor(false)}
        >
          <section
            className="post-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="post-modal-header">
              <div>
                <span className="post-eyebrow">NỘI DUNG BÀI VIẾT</span>
                <h2>{editingId ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}</h2>
              </div>

              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => setShowEditor(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="post-form-grid">
                <label>
                  Danh mục *
                  <select
                    value={form.category}
                    onChange={(event) =>
                      updateField(
                        'category',
                        event.target.value as 'News' | 'Promotion',
                      )
                    }
                  >
                    <option value="News">Tin tức</option>
                    <option value="Promotion">Khuyến mãi</option>
                  </select>
                </label>

                <label>
                  Tiêu đề *
                  <input
                    value={form.title}
                    onChange={(event) => {
                      const title = event.target.value
                      setForm((current) => ({
                        ...current,
                        title,
                        slug: makeSlug(title),
                      }))
                    }}
                    required
                  />
                </label>

                <label className="post-full-width">
                  Đường dẫn (Slug)
                  <input
                    value={form.slug}
                    onChange={(event) => updateField('slug', event.target.value)}
                    placeholder="tu-dong-tao-tu-tieu-de"
                  />
                </label>

                <label className="post-full-width">
                  Mô tả ngắn
                  <textarea
                    rows={2}
                    value={form.shortDescription}
                    onChange={(event) =>
                      updateField('shortDescription', event.target.value)
                    }
                  />
                </label>

                <div className="post-full-width">
                  <label>
                    Ảnh bìa bài viết *
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0]
                        void uploadThumbnail(file)
                        event.currentTarget.value = ''
                      }}
                    />
                  </label>

                  <p className="post-upload-note">
                    JPG, PNG hoặc WEBP · Tối đa 5 MB
                    {uploading && ' · Đang tải ảnh...'}
                  </p>

                  {form.thumbnailUrl && (
                    <div className="post-image-preview">
                      <img src={form.thumbnailUrl} alt="Ảnh bìa bài viết" />
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => updateField('thumbnailUrl', '')}
                      >
                        Xóa ảnh bìa
                      </button>
                    </div>
                  )}
                </div>

                <div className="post-full-width">
                  <label>
                    Ảnh nội dung bài viết
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      onChange={(event) => {
                        const files = event.currentTarget.files
                        void uploadGalleryImages(files)
                        event.currentTarget.value = ''
                      }}
                    />
                  </label>

                  <p className="post-upload-note">
                    Có thể chọn nhiều ảnh cùng lúc · Tối đa 30 ảnh · Mỗi ảnh tối đa 5 MB
                  </p>

                  {uploading && (
                    <p className="post-upload-note">Đang tải ảnh lên, vui lòng chờ...</p>
                  )}

                  {(form.galleryImages ?? []).length > 0 && (
                    <div className="post-gallery-editor">
                      {(form.galleryImages ?? []).map((image, index) => (
                        <div
                          className="post-gallery-editor-item"
                          key={`${image.imageUrl}-${index}`}
                        >
                          <img src={image.imageUrl} alt={image.altText ?? ''} />

                          <div className="post-gallery-editor-info">
                            <strong>Ảnh {index + 1}</strong>
                            <span>{image.altText || 'Ảnh nội dung'}</span>
                          </div>

                          <div className="post-gallery-editor-actions">
                            <button
                              type="button"
                              title="Di chuyển lên"
                              disabled={index === 0 || uploading}
                              onClick={() => moveGalleryImage(index, -1)}
                            >
                              ↑
                            </button>

                            <button
                              type="button"
                              title="Di chuyển xuống"
                              disabled={
                                index === (form.galleryImages?.length ?? 0) - 1 ||
                                uploading
                              }
                              onClick={() => moveGalleryImage(index, 1)}
                            >
                              ↓
                            </button>

                            <button
                              type="button"
                              title="Xóa ảnh"
                              disabled={uploading}
                              onClick={() => removeGalleryImage(index)}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="post-full-width">
                  Nội dung bài viết *
                  <textarea
                    rows={12}
                    value={form.content}
                    onChange={(event) => updateField('content', event.target.value)}
                    required
                  />
                </label>

                <label className="post-featured-toggle post-full-width">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) =>
                      updateField('isFeatured', event.target.checked)
                    }
                  />
                  Đánh dấu bài viết nổi bật
                </label>
              </div>

              <div className="post-modal-footer">
                <button
                  type="button"
                  className="post-btn post-btn-light"
                  disabled={saving || uploading}
                  onClick={() => setShowEditor(false)}
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  className="post-btn post-btn-primary"
                  disabled={saving || uploading}
                >
                  {saving
                    ? 'Đang lưu...'
                    : uploading
                      ? 'Đang tải ảnh...'
                      : 'Lưu bài viết'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {(detail || loadingDetail) && (
        <div
          className="post-modal-backdrop"
          onClick={() => setDetail(null)}
        >
          <section
            className="post-modal post-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {loadingDetail ? (
              <div className="post-loading">Đang tải chi tiết...</div>
            ) : detail ? (
              <>
                <div className="post-modal-header">
                  <div>
                    <span className="post-eyebrow">CHI TIẾT BÀI VIẾT</span>
                    <h2>{detail.title}</h2>
                  </div>

                  <button type="button" onClick={() => setDetail(null)}>
                    ×
                  </button>
                </div>

                <div className="post-detail-content">
                  <p>
                    <strong>Người đăng:</strong> {detail.authorName ?? '—'}
                  </p>

                  <p>
                    <strong>Người chỉnh sửa gần nhất:</strong>{' '}
                    {detail.lastEditedByName ?? '—'}
                  </p>

                  <p>
                    <strong>Người xuất bản:</strong>{' '}
                    {detail.publishedByName ?? '—'}
                  </p>

                  <p>
                    <strong>Trạng thái:</strong>{' '}
                    {STATUS_LABELS[getPostStatus(detail)]}
                  </p>

                  <p>
                    <strong>Ngày tạo:</strong> {formatDate(detail.createdAt)}
                  </p>

                  <p>
                    <strong>Ngày cập nhật:</strong> {formatDate(detail.updatedAt)}
                  </p>

                  <p>
                    <strong>Ngày xuất bản:</strong> {formatDate(detail.publishedAt)}
                  </p>

                  {detail.thumbnailUrl && (
                    <>
                      <h3>Ảnh bìa</h3>
                      <div className="post-image-preview">
                        <img src={detail.thumbnailUrl} alt="Ảnh bìa" />
                      </div>
                    </>
                  )}

                  {(detail.galleryImages ?? []).length > 0 && (
                    <>
                      <h3>Ảnh nội dung</h3>
                      <div className="post-gallery-editor">
                        {detail.galleryImages.map((image) => (
                          <div
                            className="post-gallery-editor-item"
                            key={image.postImageId ?? image.imageUrl}
                          >
                            <img
                              src={image.imageUrl}
                              alt={image.altText ?? ''}
                            />
                            <div className="post-gallery-editor-info">
                              <strong>
                                {image.altText || 'Ảnh nội dung'}
                              </strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  <h3>Lịch sử thao tác</h3>

                  {detail.history?.length ? (
                    <div className="post-history">
                      {detail.history.map((item) => (
                        <div
                          key={item.postHistoryId}
                          className="post-history-item"
                        >
                          <strong>
                            {ACTION_LABELS[item.action] ?? item.action}
                          </strong>

                          <span>
                            {item.staffName ?? 'Nhân viên'} ·{' '}
                            {formatDate(item.createdAt)}
                          </span>

                          {item.description && <p>{item.description}</p>}

                          {(item.oldStatus || item.newStatus) && (
                            <small>
                              {item.oldStatus ?? '—'} → {item.newStatus ?? '—'}
                            </small>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p>Chưa có lịch sử thao tác.</p>
                  )}
                </div>
              </>
            ) : null}
          </section>
        </div>
      )}
    </div>
  )
}
