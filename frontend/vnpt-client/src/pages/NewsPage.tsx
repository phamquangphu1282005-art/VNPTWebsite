
import { useEffect, useMemo, useState } from 'react'
import './NewsPage.css'

type Category = 'news' | 'promotion'
type Tab = 'all' | Category

type ApiPost = {
  postId: number
  category: string
  title: string
  slug: string
  shortDescription: string | null
  content: string
  thumbnailUrl: string | null
  isFeatured: boolean
  publishedAt: string | null
}

type ApiResponse = {
  items: ApiPost[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

type Article = {
  id: number
  type: Category
  category: string
  title: string
  excerpt: string
  date: string
  image: string
  featured: boolean
  content: string
}

const API_URL = 'http://localhost:5054/api/posts'

function formatDate(value: string | null): string {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date)
}

function mapPost(post: ApiPost): Article {
  const isPromotion = post.category === 'Promotion'

  return {
    id: post.postId,
    type: isPromotion ? 'promotion' : 'news',
    category: isPromotion ? 'Khuyến mãi' : 'Tin tức VNPT',
    title: post.title,
    excerpt: post.shortDescription || '',
    date: formatDate(post.publishedAt),
    image: post.thumbnailUrl || '',
    featured: post.isFeatured,
    content: post.content
  }
}

function NewsPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [tab, setTab] = useState<Tab>('all')
  const [keyword, setKeyword] = useState('')
  const [selected, setSelected] = useState<Article | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadPosts() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_URL}?page=1&pageSize=50`,
          { signal: controller.signal }
        )

        if (!response.ok) {
          throw new Error(`Không thể tải bài viết (HTTP ${response.status}).`)
        }

        const data: ApiResponse = await response.json()

        setArticles(
          Array.isArray(data.items)
            ? data.items.map(mapPost)
            : []
        )
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return

        setError(
          err instanceof Error
            ? err.message
            : 'Đã xảy ra lỗi khi tải tin tức.'
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadPosts()

    return () => controller.abort()
  }, [])

  const filtered = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase()

    return articles.filter(item => {
      const matchTab = tab === 'all' || item.type === tab

      const text = [
        item.title,
        item.excerpt,
        item.category,
        item.content
      ].join(' ').toLowerCase()

      const matchKeyword =
        !normalizedKeyword || text.includes(normalizedKeyword)

      return matchTab && matchKeyword
    })
  }, [articles, tab, keyword])

  const featured =
    filtered.find(item => item.featured) ||
    filtered.find(item => item.type === 'promotion') ||
    filtered[0] ||
    null

  const promotions = filtered.filter(
    item => item.type === 'promotion'
  )

  const news = filtered.filter(
    item => item.type === 'news'
  )

  return (
    <main className="news-page">
      <div className="news-topline">
        <div className="container">
          <span>VNPT</span>
          <span className="news-topline-separator">/</span>
          <span>Tin tức & Khuyến mãi</span>
        </div>
      </div>

      <div className="container news-container">
        <header className="news-heading">
          <div>
            <span className="news-eyebrow">CẬP NHẬT TỪ VNPT</span>
            <h1>Tin tức & Khuyến mãi</h1>
            <p>
              Tin tức mới, thông tin dịch vụ và những chương trình
              ưu đãi dành cho khách hàng.
            </p>
          </div>

          <div className="news-heading-mark">
            NEWS<span>&</span>OFFERS
          </div>
        </header>

        <section className="news-toolbar">
          <div className="news-tabs" aria-label="Lọc nội dung">
            <button
              className={tab === 'all' ? 'active' : ''}
              onClick={() => setTab('all')}
            >
              Tất cả
            </button>

            <button
              className={tab === 'news' ? 'active' : ''}
              onClick={() => setTab('news')}
            >
              Tin tức
            </button>

            <button
              className={tab === 'promotion' ? 'active' : ''}
              onClick={() => setTab('promotion')}
            >
              Khuyến mãi
            </button>
          </div>

          <label className="news-search">
            <span>⌕</span>
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="Tìm kiếm tin tức, khuyến mãi..."
            />
          </label>
        </section>

        {loading && (
          <div className="news-no-result">
            Đang tải tin tức và khuyến mãi...
          </div>
        )}

        {!loading && error && (
          <div className="news-no-result" role="alert">
            {error}
            <button
              className="news-card-link"
              onClick={() => window.location.reload()}
            >
              Tải lại trang <span>→</span>
            </button>
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div className="news-no-result">
            Hiện chưa có tin tức hoặc chương trình khuyến mãi được xuất bản.
          </div>
        )}

        {!loading && !error && articles.length > 0 && (
          <>
            {featured && tab === 'all' && !keyword.trim() && (
              <section className="news-featured">
                <button
                  className="news-featured-image"
                  onClick={() => setSelected(featured)}
                  aria-label="Xem bài nổi bật"
                >
                  {featured.image && (
                    <img src={featured.image} alt={featured.title} />
                  )}
                  <span className="news-image-tag">NỔI BẬT</span>
                </button>

                <div className="news-featured-content">
                  <span
                    className={`news-category ${
                      featured.type === 'promotion'
                        ? 'promotion-label'
                        : ''
                    }`}
                  >
                    {featured.category.toUpperCase()}
                  </span>

                  <span className="news-featured-date">
                    {featured.date}
                  </span>

                  <h2>{featured.title}</h2>
                  <p>{featured.excerpt}</p>

                  <button
                    className="news-read-more"
                    onClick={() => setSelected(featured)}
                  >
                    Xem nội dung <span>→</span>
                  </button>
                </div>
              </section>
            )}

            {(tab === 'all' || tab === 'promotion') && (
              <section className="news-content-section">
                <div className="news-section-heading">
                  <div>
                    <span className="news-section-kicker">
                      ƯU ĐÃI DÀNH CHO BẠN
                    </span>
                    <h2>Chương trình khuyến mãi</h2>
                  </div>

                  <span className="news-count">
                    {promotions.length} chương trình
                  </span>
                </div>

                {promotions.length > 0 ? (
                  <div className="news-promotion-grid">
                    {promotions.map(item => (
                      <article
                        className="news-promotion-card"
                        key={item.id}
                      >
                        <button
                          className="news-card-image"
                          onClick={() => setSelected(item)}
                        >
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.title}
                              loading="lazy"
                            />
                          )}
                          <span className="news-image-tag">
                            ƯU ĐÃI
                          </span>
                        </button>

                        <div className="news-card-body">
                          <div className="news-card-meta">
                            <span className="news-category promotion-label">
                              Khuyến mãi
                            </span>
                            <time>{item.date}</time>
                          </div>

                          <h3>{item.title}</h3>
                          <p>{item.excerpt}</p>

                          <button
                            className="news-card-link"
                            onClick={() => setSelected(item)}
                          >
                            Xem chi tiết <span>→</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="news-no-result">
                    Không tìm thấy chương trình khuyến mãi phù hợp.
                  </p>
                )}
              </section>
            )}

            {(tab === 'all' || tab === 'news') && (
              <section className="news-content-section news-latest-section">
                <div className="news-section-heading">
                  <div>
                    <span className="news-section-kicker">
                      THÔNG TIN MỚI NHẤT
                    </span>
                    <h2>Tin tức VNPT</h2>
                  </div>

                  <span className="news-count">
                    {news.length} bài viết
                  </span>
                </div>

                {news.length > 0 ? (
                  <div className="news-article-grid">
                    {news.map(item => (
                      <article
                        className="news-article-card"
                        key={item.id}
                      >
                        <button
                          className="news-article-image"
                          onClick={() => setSelected(item)}
                        >
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.title}
                              loading="lazy"
                            />
                          )}
                        </button>

                        <div className="news-article-content">
                          <div className="news-card-meta">
                            <span className="news-category">
                              {item.category}
                            </span>
                            <time>{item.date}</time>
                          </div>

                          <h3>{item.title}</h3>
                          <p>{item.excerpt}</p>

                          <button
                            className="news-card-link"
                            onClick={() => setSelected(item)}
                          >
                            Đọc tiếp <span>→</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="news-no-result">
                    Không tìm thấy bài viết phù hợp.
                  </p>
                )}
              </section>
            )}

            {filtered.length === 0 && (
              <p className="news-no-result">
                Không tìm thấy nội dung phù hợp với từ khóa tìm kiếm.
              </p>
            )}
          </>
        )}
      </div>

      {selected && (
        <div
          className="news-modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <article
            className="news-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="news-modal-close"
              onClick={() => setSelected(null)}
              aria-label="Đóng"
            >
              ×
            </button>

            {selected.image && (
              <img src={selected.image} alt={selected.title} />
            )}

            <div className="news-modal-content">
              <div className="news-card-meta">
                <span
                  className={`news-category ${
                    selected.type === 'promotion'
                      ? 'promotion-label'
                      : ''
                  }`}
                >
                  {selected.category}
                </span>

                <time>{selected.date}</time>
              </div>

              <h2>{selected.title}</h2>

              {selected.excerpt && (
                <p className="news-modal-excerpt">
                  {selected.excerpt}
                </p>
              )}

              <div className="news-modal-body">
                {selected.content}
              </div>
            </div>
          </article>
        </div>
      )}
    </main>
  )
}

export default NewsPage
