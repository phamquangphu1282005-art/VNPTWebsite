
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  assignStaffConversation,
  claimNextStaffConversation,
  closeStaffConversation,
  createStaffHubConnection,
  getAssignableStaff,
  getStaffConversations,
  getStaffMessages,
  releaseStaffConversation,
  sendStaffMessage,
  type AssignableChatStaff,
  type ChatMessage,
  type StaffConversation,
} from '../../services/chatService'
import type { HubConnection } from '@microsoft/signalr'
import './AdminLiveChatPage.css'

type FilterStatus = 'All' | 'Bot' | 'Waiting' | 'Active' | 'Closed'

function formatDate(value?: string | null) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  })
}

function statusLabel(status: string) {
  switch ((status || '').toLowerCase()) {
    case 'bot':
      return 'AI đang hỗ trợ'
    case 'waiting':
      return 'Đang chờ'
    case 'active':
      return 'Đang xử lý'
    case 'closed':
      return 'Đã kết thúc'
    default:
      return status
  }
}

function senderLabel(message: ChatMessage, staffName?: string) {
  const senderType = (message.senderType || '').toLowerCase()

  switch (senderType) {
    case 'visitor':
      return 'Khách hàng'
    case 'bot':
      return message.senderName || 'Trợ lý AI VNPT'
    case 'staff':
      return message.senderName || staffName || 'Nhân viên VNPT'
    case 'system':
      return 'Hệ thống'
    default:
      return message.senderName || 'VNPT'
  }
}

function messageClass(message: ChatMessage) {
  const senderType = (message.senderType || '').toLowerCase()

  switch (senderType) {
    case 'staff':
      return 'from-staff'
    case 'bot':
      return 'from-bot'
    case 'system':
      return 'from-system'
    default:
      return 'from-visitor'
  }
}

function AdminLiveChatPage() {
  const { token, staff } = useAuth()

  const [filter, setFilter] = useState<FilterStatus>('All')
  const [keyword, setKeyword] = useState('')
  const [items, setItems] = useState<StaffConversation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [claiming, setClaiming] = useState(false)
  const [releasing, setReleasing] = useState(false)
  const [error, setError] = useState('')

  const [statistics, setStatistics] = useState({
    waitingCount: 0,
    activeCount: 0,
  })

  const [assignableStaff, setAssignableStaff] = useState<AssignableChatStaff[]>([])
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('')
  const [assigning, setAssigning] = useState(false)

  const isCoordinator =
    staff?.roleCode === 'ADMIN' || staff?.roleCode === 'MANAGER'

  const connectionRef = useRef<HubConnection | null>(null)
  const selectedIdRef = useRef<string | null>(null)
  const messageEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    selectedIdRef.current = selectedId
  }, [selectedId])

  // Tải danh sách hội thoại
  const loadConversations = useCallback(async () => {
    if (!token) return

    try {
      setLoadingList(true)

      const response = await getStaffConversations(token, {
        status: filter === 'All' ? undefined : filter,
        keyword: keyword.trim() || undefined,
        page: 1,
        pageSize: 100,
      })

      setItems(response.items ?? [])
      setStatistics(
        response.statistics ?? {
          waitingCount: 0,
          activeCount: 0,
        },
      )
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không tải được danh sách hội thoại.',
      )
    } finally {
      setLoadingList(false)
    }
  }, [token, filter, keyword])

  // Tải lịch sử tin nhắn
  const loadMessages = useCallback(async (conversationId: string) => {
    if (!token) return

    try {
      setLoadingMessages(true)

      const response = await getStaffMessages(token, conversationId)

      setMessages(response.messages ?? [])
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không tải được lịch sử trò chuyện.',
      )
    } finally {
      setLoadingMessages(false)
    }
  }, [token])

  useEffect(() => {
    void loadConversations()
  }, [loadConversations])

  // Chỉ Admin/Manager mới tải danh sách nhân viên để điều phối
  useEffect(() => {
    if (!token || !isCoordinator) {
      setAssignableStaff([])
      return
    }

    let cancelled = false

    const loadStaff = async () => {
      try {
        const result = await getAssignableStaff(token)

        if (!cancelled) {
          setAssignableStaff(result)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không tải được danh sách nhân viên.',
          )
        }
      }
    }

    void loadStaff()

    return () => {
      cancelled = true
    }
  }, [token, isCoordinator])

  // Kết nối SignalR
  useEffect(() => {
    if (!token) return

    let cancelled = false
    let connection: HubConnection | null = null

    const start = async () => {
      try {
        connection = createStaffHubConnection(token)
        connectionRef.current = connection

        connection.on('ConversationUpdated', () => {
          void loadConversations()
        })

        connection.on('MessageReceived', (message: ChatMessage) => {
          void loadConversations()

          if (message.conversationId === selectedIdRef.current) {
            setMessages((current) => {
              if (
                current.some(
                  (item) =>
                    item.chatMessageId === message.chatMessageId,
                )
              ) {
                return current
              }

              return [...current, message].sort(
                (a, b) =>
                  new Date(a.sentAt).getTime() -
                  new Date(b.sentAt).getTime(),
              )
            })
          }
        })

        connection.on(
          'ConversationClosed',
          (data: { conversationId?: string }) => {
            if (data?.conversationId === selectedIdRef.current) {
              setError('Hội thoại này đã được kết thúc.')
            }

            void loadConversations()
          },
        )

        await connection.start()

        if (cancelled) {
          await connection.stop()
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không kết nối được máy chủ Live Chat.',
          )
        }
      }
    }

    void start()

    return () => {
      cancelled = true

      if (connection) {
        connection.off('ConversationUpdated')
        connection.off('MessageReceived')
        connection.off('ConversationClosed')
        void connection.stop()
      }

      if (connectionRef.current === connection) {
        connectionRef.current = null
      }
    }
  }, [token, loadConversations])

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [messages])

  // Chọn hội thoại để xem
  async function handleSelectConversation(
    conversation: StaffConversation,
  ) {
    setSelectedId(conversation.conversationId)
    selectedIdRef.current = conversation.conversationId
    setMessages([])
    setDraft('')
    setError('')

    try {
      const connection = connectionRef.current

      if (connection?.state === 'Connected') {
        await connection.invoke(
          'JoinConversation',
          conversation.conversationId,
        )
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không tham gia được hội thoại thời gian thực.',
      )
    }

    await loadMessages(conversation.conversationId)
  }

  // Nhận khách đang chờ lâu nhất
  async function handleClaimNextConversation() {
    if (!token || claiming) return

    try {
      setClaiming(true)
      setError('')

      const result = await claimNextStaffConversation(token)

      if (!result.data) {
        setError(result.message || 'Hiện không có khách đang chờ.')
        await loadConversations()
        return
      }

      const conversationId = result.data.conversationId

      await loadConversations()

      setSelectedId(conversationId)
      selectedIdRef.current = conversationId
      setMessages([])
      setDraft('')

      const connection = connectionRef.current

      if (connection?.state === 'Connected') {
        await connection.invoke(
          'JoinConversation',
          conversationId,
        )
      }

      await loadMessages(conversationId)

      setError(result.message || 'Đã nhận khách thành công.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể nhận khách đang chờ.',
      )

      await loadConversations()
    } finally {
      setClaiming(false)
    }
  }

  // Bàn giao hội thoại về hàng đợi
  async function handleReleaseConversation() {
    if (!token || !selectedId || releasing) return

    const confirmed = window.confirm(
      'Bạn muốn bàn giao hội thoại này về hàng đợi để nhân viên khác tiếp nhận?',
    )

    if (!confirmed) return

    try {
      setReleasing(true)
      setError('')

      const result = await releaseStaffConversation(
        token,
        selectedId,
      )

      await loadConversations()

      setError(result.message || 'Đã bàn giao hội thoại.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể bàn giao hội thoại.',
      )

      await loadConversations()
    } finally {
      setReleasing(false)
    }
  }

  // Gửi tin nhắn: chỉ người đang phụ trách mới được gửi
  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const content = draft.trim()

    if (!token || !selectedId || !content || sending) return

    const selected = items.find(
      (item) => item.conversationId === selectedId,
    )

    if (selected?.status !== 'Active' || !selected.isAssignedToMe) {
      setError(
        'Bạn chưa được phân công xử lý hội thoại này nên không thể gửi tin nhắn.',
      )
      return
    }

    try {
      setSending(true)
      setError('')

      const message = await sendStaffMessage(
        token,
        selectedId,
        content,
      )

      setMessages((current) => {
        if (
          current.some(
            (item) => item.chatMessageId === message.chatMessageId,
          )
        ) {
          return current
        }

        return [...current, message].sort(
          (a, b) =>
            new Date(a.sentAt).getTime() -
            new Date(b.sentAt).getTime(),
        )
      })

      setDraft('')
      await loadConversations()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gửi tin nhắn thất bại.',
      )
    } finally {
      setSending(false)
    }
  }

  // Admin/Manager điều phối nhân viên
  async function handleAssignConversation() {
    if (!token || !selectedId || !isCoordinator || assigning) return

    const staffAccountId = selectedAssigneeId
      ? Number(selectedAssigneeId)
      : null

    try {
      setAssigning(true)
      setError('')

      const result = await assignStaffConversation(
        token,
        selectedId,
        staffAccountId,
      )

      await loadConversations()

      setError(result.message || 'Đã cập nhật người phụ trách.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật người phụ trách.',
      )
    } finally {
      setAssigning(false)
    }
  }

  // Kết thúc hội thoại
  async function handleCloseConversation() {
    if (!token || !selectedId) return

    if (!canCloseSelected) {
      setError('Bạn không có quyền kết thúc hội thoại này.')
      return
    }

    const confirmed = window.confirm(
      'Bạn có chắc muốn kết thúc hội thoại này?',
    )

    if (!confirmed) return

    try {
      setError('')

      await closeStaffConversation(token, selectedId)

      await loadConversations()

      setError('Đã kết thúc hội thoại.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể kết thúc hội thoại.',
      )
    }
  }

  const selectedConversation = items.find(
    (item) => item.conversationId === selectedId,
  )

  const isAssignedToMe =
    selectedConversation?.isAssignedToMe === true

  const canCloseSelected =
    isCoordinator || isAssignedToMe

  const canReply =
    selectedConversation?.status === 'Active' &&
    isAssignedToMe

  useEffect(() => {
    setSelectedAssigneeId(
      selectedConversation?.assignedStaffAccountId != null
        ? String(selectedConversation.assignedStaffAccountId)
        : '',
    )
  }, [
    selectedConversation?.conversationId,
    selectedConversation?.assignedStaffAccountId,
  ])

  return (
    <section className="live-chat-page">
      {/* Tiêu đề */}
      <div className="live-chat-heading">
        <div>
          <span className="live-chat-eyebrow">
            CHĂM SÓC KHÁCH HÀNG
          </span>

          <h1>Quản lý Live Chat</h1>

          <p>
            Theo dõi hội thoại AI, tiếp nhận yêu cầu và trao đổi trực tiếp
            với khách hàng.
          </p>
        </div>

        <div className="live-chat-heading-actions">
          <button
            type="button"
            className="live-chat-claim-button"
            onClick={() => void handleClaimNextConversation()}
            disabled={claiming}
          >
            {claiming ? 'Đang nhận khách...' : '＋ Nhận khách tiếp theo'}
          </button>

          <button
            type="button"
            className="live-chat-refresh"
            onClick={() => void loadConversations()}
            disabled={loadingList}
          >
            ↻ Làm mới
          </button>
        </div>
      </div>

      {/* Thống kê */}
      <div className="live-chat-stats">
        <div className="live-chat-stat">
          <span>Đang chờ nhân viên</span>
          <strong>{statistics.waitingCount}</strong>
        </div>

        <div className="live-chat-stat">
          <span>Nhân viên đang xử lý</span>
          <strong>{statistics.activeCount}</strong>
        </div>

        <div className="live-chat-stat">
          <span>Tổng hội thoại đang hiển thị</span>
          <strong>{items.length}</strong>
        </div>
      </div>

      {error && (
        <div className="live-chat-alert">
          {error}
        </div>
      )}

      <div className="live-chat-workspace">
        {/* Danh sách hội thoại */}
        <aside className="live-chat-list-panel">
          <div className="live-chat-list-header">
            <h2>Hội thoại khách hàng</h2>

            <input
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm theo mã hội thoại..."
              aria-label="Tìm hội thoại"
            />

            <div className="live-chat-filters">
              {(
                ['All', 'Bot', 'Waiting', 'Active', 'Closed'] as FilterStatus[]
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={filter === status ? 'active' : ''}
                  onClick={() => setFilter(status)}
                >
                  {status === 'All' ? 'Tất cả' : statusLabel(status)}
                </button>
              ))}
            </div>
          </div>

          <div className="live-chat-conversation-list">
            {loadingList ? (
              <div className="live-chat-empty">
                Đang tải hội thoại...
              </div>
            ) : items.length === 0 ? (
              <div className="live-chat-empty">
                Chưa có hội thoại phù hợp.
              </div>
            ) : (
              items.map((conversation) => (
                <button
                  type="button"
                  key={conversation.conversationId}
                  className={`live-chat-conversation${
                    selectedId === conversation.conversationId
                      ? ' selected'
                      : ''
                  }`}
                  onClick={() =>
                    void handleSelectConversation(conversation)
                  }
                >
                  <span className="live-chat-customer-avatar">
                    KH
                  </span>

                  <span className="live-chat-conversation-body">
                    <span className="live-chat-conversation-top">
                      <strong>Khách hàng</strong>

                      <time>
                        {formatDate(conversation.lastMessageAt)}
                      </time>
                    </span>

                    <span className="live-chat-preview">
                      {conversation.lastMessage || 'Chưa có tin nhắn'}
                    </span>

                    <span className="live-chat-conversation-bottom">
                      <small>
                        {conversation.conversationId
                          .slice(0, 8)
                          .toUpperCase()}
                      </small>

                      <span
                        className={`live-chat-status status-${conversation.status.toLowerCase()}`}
                      >
                        {statusLabel(conversation.status)}
                      </span>
                    </span>

                    {conversation.assignedStaffName && (
                      <small className="live-chat-assignee">
                        Phụ trách: {conversation.assignedStaffName}
                      </small>
                    )}
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Khung hội thoại */}
        <section className="live-chat-thread">
          {selectedConversation ? (
            <>
              <header className="live-chat-thread-header">
                <div>
                  <strong>Khách hàng</strong>

                  <small>
                    Mã: {selectedConversation.conversationId}
                    {' · '}
                    {statusLabel(selectedConversation.status)}
                  </small>

                  <small>
                    Nhân viên phụ trách:{' '}
                    {selectedConversation.assignedStaffName ||
                      'Chưa phân công'}
                  </small>

                  {selectedConversation.status === 'Bot' && (
                    <small className="live-chat-ai-note">
                      Trợ lý AI đang tự động hỗ trợ khách hàng.
                    </small>
                  )}

                  {selectedConversation.status === 'Waiting' && (
                    <small className="live-chat-ai-note">
                      Hội thoại đang trong hàng đợi, chờ nhân viên tiếp nhận.
                    </small>
                  )}

                  {selectedConversation.status === 'Active' &&
                    !isAssignedToMe && (
                      <small className="live-chat-ai-note">
                        Nhân viên khác đang phụ trách hội thoại này.
                      </small>
                    )}

                  {/* Chỉ Admin/Manager được điều phối */}
                  {isCoordinator &&
                    selectedConversation.status !== 'Closed' && (
                      <div className="live-chat-assignment">
                        <label htmlFor="live-chat-assignee">
                          Điều phối nhân viên phụ trách
                        </label>

                        <div className="live-chat-assignment-controls">
                          <select
                            id="live-chat-assignee"
                            value={selectedAssigneeId}
                            onChange={(event) =>
                              setSelectedAssigneeId(event.target.value)
                            }
                            disabled={assigning}
                          >
                            <option value="">Chưa phân công</option>

                            {assignableStaff.map((person) => (
                              <option
                                key={person.staffAccountId}
                                value={String(person.staffAccountId)}
                              >
                                {person.fullName} — {person.roleName}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              void handleAssignConversation()
                            }
                            disabled={assigning}
                          >
                            {assigning ? 'Đang lưu...' : 'Cập nhật'}
                          </button>
                        </div>
                      </div>
                    )}
                </div>

                <div className="live-chat-thread-actions">
                  {selectedConversation.status === 'Active' &&
                    isAssignedToMe && (
                      <button
                        type="button"
                        className="live-chat-release-button"
                        onClick={() =>
                          void handleReleaseConversation()
                        }
                        disabled={releasing}
                      >
                        {releasing ? 'Đang bàn giao...' : 'Bàn giao'}
                      </button>
                    )}

                  {selectedConversation.status !== 'Closed' &&
                    canCloseSelected && (
                      <button
                        type="button"
                        className="live-chat-close-button"
                        onClick={() =>
                          void handleCloseConversation()
                        }
                      >
                        Kết thúc chat
                      </button>
                    )}
                </div>
              </header>

              {/* Tin nhắn */}
              <div className="live-chat-messages">
                {loadingMessages ? (
                  <div className="live-chat-empty">
                    Đang tải tin nhắn...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="live-chat-empty">
                    Chưa có tin nhắn trong hội thoại này.
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.chatMessageId}
                      className={`live-chat-message-row ${messageClass(message)}`}
                    >
                      <div className="live-chat-message">
                        <span className="live-chat-message-sender">
                          {senderLabel(message, staff?.fullName)}
                        </span>

                        <p>{message.content}</p>

                        <time>
                          {formatDate(message.sentAt)}
                        </time>
                      </div>
                    </div>
                  ))
                )}

                <div ref={messageEndRef} />
              </div>

              {/* Khu vực trả lời */}
              {selectedConversation.status === 'Closed' ? (
                <div className="live-chat-closed-note">
                  Hội thoại đã kết thúc.
                </div>
              ) : canReply ? (
                <form
                  className="live-chat-reply"
                  onSubmit={handleSend}
                >
                  <textarea
                    value={draft}
                    onChange={(event) =>
                      setDraft(event.target.value)
                    }
                    placeholder="Nhập nội dung trả lời khách hàng..."
                    rows={2}
                    maxLength={4000}
                  />

                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                  >
                    {sending ? 'Đang gửi...' : 'Gửi tin nhắn'}
                  </button>
                </form>
              ) : (
                <div className="live-chat-closed-note">
                  {selectedConversation.status === 'Bot'
                    ? 'Trợ lý AI đang hỗ trợ khách hàng. Nhân viên chỉ có thể trả lời sau khi hội thoại được chuyển vào hàng đợi và tiếp nhận.'
                    : selectedConversation.status === 'Waiting'
                      ? 'Hội thoại đang chờ. Bấm “Nhận khách tiếp theo” để tiếp nhận và trả lời khách hàng.'
                      : 'Bạn có thể xem lịch sử nhưng không thể trả lời vì nhân viên khác đang phụ trách hội thoại này.'}
                </div>
              )}
            </>
          ) : (
            <div className="live-chat-thread-placeholder">
              <span>☏</span>

              <strong>Chọn một hội thoại</strong>

              <p>
                Chọn khách hàng ở danh sách bên trái để xem lịch sử
                AI tư vấn và trả lời tin nhắn.
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

export default AdminLiveChatPage
