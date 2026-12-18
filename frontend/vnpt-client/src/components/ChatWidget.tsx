
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  createVisitorConversation,
  createVisitorHubConnection,
  getVisitorMessages,
  sendVisitorMessage,
  type ChatMessage as ApiChatMessage,
  type VisitorChatSession,
} from '../services/chatService'

import type { HubConnection } from '@microsoft/signalr'
import './ChatWidget.css'

type DisplayMessage = {
  id: number
  sender: 'bot' | 'user'
  text: string
  senderName?: string
  sentAt?: string
}

type ChatStatus =
  | 'connecting'
  | 'bot'
  | 'waiting'
  | 'active'
  | 'closed'
  | 'error'

const SESSION_KEY = 'vnpt_live_chat_session'

const QUICK_QUESTIONS = [
  'Tư vấn dịch vụ Internet',
  'Tìm hiểu gói cước',
  'Đăng ký dịch vụ',
  'Báo hỏng Internet',
  'Gặp nhân viên tư vấn',
]

const ZALO_URL = 'https://zalo.me/'

function getStoredSession(): VisitorChatSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null

    const session = JSON.parse(raw) as VisitorChatSession

    if (!session.conversationId || !session.visitorToken) {
      sessionStorage.removeItem(SESSION_KEY)
      return null
    }

    return session
  } catch {
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }
}

async function createNewSession(): Promise<VisitorChatSession> {
  const session = await createVisitorConversation()
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

function mapApiMessage(message: ApiChatMessage): DisplayMessage {
  const senderType = (message.senderType || '').toLowerCase()
  const isVisitor = senderType === 'visitor'

  let senderName = message.senderName

  if (!senderName) {
    if (isVisitor) {
      senderName = 'Bạn'
    } else if (senderType === 'bot') {
      senderName = 'Trợ lý VNPT'
    } else if (senderType === 'staff') {
      senderName = 'Nhân viên VNPT'
    } else {
      senderName = 'VNPT'
    }
  }

  return {
    id: message.chatMessageId,
    sender: isVisitor ? 'user' : 'bot',
    text: message.content,
    senderName,
    sentAt: message.sentAt,
  }
}

function addMessage(
  current: DisplayMessage[],
  incoming: DisplayMessage,
): DisplayMessage[] {
  if (current.some((item) => item.id === incoming.id)) {
    return current
  }

  return [...current, incoming].sort((a, b) => {
    const timeA = a.sentAt ? new Date(a.sentAt).getTime() : 0
    const timeB = b.sentAt ? new Date(b.sentAt).getTime() : 0

    if (timeA && timeB && timeA !== timeB) {
      return timeA - timeB
    }

    return a.id - b.id
  })
}

function mapApiStatus(status: string): ChatStatus {
  switch ((status || '').toLowerCase()) {
    case 'bot':
      return 'bot'
    case 'waiting':
      return 'waiting'
    case 'active':
      return 'active'
    case 'closed':
      return 'closed'
    default:
      return 'bot'
  }
}

function getStatusText(status: ChatStatus): string {
  switch (status) {
    case 'connecting':
      return 'Đang kết nối...'
    case 'bot':
      return 'Trợ lý VNPT đang hỗ trợ'
    case 'waiting':
      return 'Đang chờ nhân viên hỗ trợ'
    case 'active':
      return 'Đang trò chuyện với nhân viên'
    case 'closed':
      return 'Hội thoại đã kết thúc'
    case 'error':
      return 'Không thể kết nối máy chủ'
    default:
      return 'Trợ lý VNPT đang hỗ trợ'
  }
}

function ConsultantAvatar() {
  return (
    <span className="vnpt-consultant-avatar" aria-hidden="true">
      <svg viewBox="0 0 64 64" role="presentation">
        <circle cx="32" cy="32" r="31" fill="#e8f5ff" />
        <path d="M13 58c2-12 9-18 19-18s17 6 19 18" fill="#0877bd" />
        <path d="M22 26c0-11 4-17 11-17s11 6 11 17v7c0 9-5 15-11 15s-11-6-11-15z" fill="#f2c6a5" />
        <path d="M20 27c-2-13 4-21 14-21 9 0 15 7 13 21l-4-7c-6 1-12-1-16-5-1 5-3 9-7 12z" fill="#263b53" />
        <path d="M23 40l9 8 9-8 5 4-7 14H25l-7-14z" fill="#fff" />
        <path d="M21 25c-5 0-6 8-2 12l4-2m21-10c5 0 6 8 2 12l-4-2" fill="none" stroke="#0877bd" strokeWidth="3" strokeLinecap="round" />
        <path d="M25 29h4m6 0h4" stroke="#263b53" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 37c2 2 4 2 6 0" fill="none" stroke="#a75f50" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <i />
    </span>
  )
}

export default function ChatWidget() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>('connecting')
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const messageEndRef = useRef<HTMLDivElement>(null)
  const connectionRef = useRef<HubConnection | null>(null)
  const sessionRef = useRef<VisitorChatSession | null>(null)
  const sendingRef = useRef(false)

  const stopConnection = useCallback(async () => {
    const connection = connectionRef.current
    connectionRef.current = null

    if (connection) {
      try {
        await connection.stop()
      } catch {
        // Bỏ qua lỗi khi đóng kết nối cũ.
      }
    }
  }, [])

  useEffect(() => {
    if (!isChatOpen) return

    let cancelled = false
    let currentConnection: HubConnection | null = null

    async function initializeChat() {
      setStatus('connecting')
      setErrorMessage('')
      setMessages([])
      sessionRef.current = null

      await stopConnection()

      try {
        let session = resetKey === 0 ? getStoredSession() : null

        if (!session) {
          session = await createNewSession()
        }

        if (cancelled) return

        sessionRef.current = session

        let history

        try {
          history = await getVisitorMessages(session)
        } catch (error) {
          const errorText =
            error instanceof Error ? error.message.toLowerCase() : ''

          if (
            errorText.includes('401') ||
            errorText.includes('403') ||
            errorText.includes('phiên trò chuyện')
          ) {
            sessionStorage.removeItem(SESSION_KEY)
            session = await createNewSession()

            if (cancelled) return

            sessionRef.current = session
            history = await getVisitorMessages(session)
          } else {
            throw error
          }
        }

        if (cancelled) return

        setMessages(history.messages.map(mapApiMessage))

        const initialStatus = mapApiStatus(history.status)
        setStatus(initialStatus)

        if (initialStatus === 'closed') {
          return
        }

        const connection = createVisitorHubConnection(session)
        currentConnection = connection
        connectionRef.current = connection

        connection.on('MessageReceived', (data: ApiChatMessage) => {
          if (cancelled) return

          setMessages((current) =>
            addMessage(current, mapApiMessage(data)),
          )

          const senderType = (data.senderType || '').toLowerCase()

          if (senderType === 'staff') {
            setStatus('active')
          } else if (senderType === 'bot') {
            // Tin nhắn AI không đồng nghĩa với việc đã chuyển nhân viên.
            setStatus((current) =>
              current === 'active' ? 'active' : 'bot',
            )
          }
        })

        connection.on('ConversationClosed', () => {
          if (!cancelled) {
            setStatus('closed')
          }
        })

        connection.onreconnecting(() => {
          if (!cancelled) {
            setStatus('connecting')
          }
        })

        connection.onreconnected(() => {
          if (!cancelled) {
            // Giữ nguyên trạng thái hội thoại, không tự chuyển sang Active.
            setStatus((current) =>
              current === 'connecting' ? initialStatus : current,
            )
          }
        })

        connection.onclose(() => {
          if (!cancelled) {
            setStatus((current) =>
              current === 'closed' ? 'closed' : 'error',
            )
          }
        })

        await connection.start()

        if (cancelled) {
          await connection.stop()
          return
        }
      } catch (error) {
        if (cancelled) return

        console.error('Live Chat initialization error:', error)

        setStatus('error')
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Không thể kết nối Live Chat. Vui lòng thử lại.',
        )
      }
    }

    void initializeChat()

    return () => {
      cancelled = true

      if (currentConnection) {
        if (connectionRef.current === currentConnection) {
          connectionRef.current = null
        }

        void currentConnection.stop()
      }
    }
  }, [isChatOpen, resetKey, stopConnection])

  useEffect(() => {
    if (isChatOpen) {
      messageEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isChatOpen])

  async function sendMessage(text: string) {
    const content = text.trim()

    if (
      !content ||
      isSending ||
      sendingRef.current ||
      status === 'closed' ||
      status === 'error'
    ) {
      return
    }

    const session = sessionRef.current

    if (!session) {
      setErrorMessage('Phiên trò chuyện chưa sẵn sàng. Vui lòng thử lại.')
      return
    }

    sendingRef.current = true
    setIsSending(true)
    setInput('')
    setErrorMessage('')

    try {
      const sentMessage = await sendVisitorMessage(session, content)

      setMessages((current) =>
        addMessage(current, mapApiMessage(sentMessage)),
      )

      // Lấy trạng thái mới nhất vì API có thể đã nhận phản hồi AI
      // hoặc chuyển hội thoại sang nhân viên ngay trong request này.
      try {
        const latestHistory = await getVisitorMessages(session)

        setMessages((current) => {
          let updated = current

          for (const message of latestHistory.messages) {
            updated = addMessage(updated, mapApiMessage(message))
          }

          return updated
        })

        setStatus(mapApiStatus(latestHistory.status))
      } catch {
        // Tin nhắn đã gửi thành công; không báo lỗi gửi chỉ vì tải lại lịch sử thất bại.
      }
    } catch (error) {
      setInput(content)

      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Không gửi được tin nhắn. Vui lòng thử lại.',
      )
    } finally {
      sendingRef.current = false
      setIsSending(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  function handleReset() {
    sessionStorage.removeItem(SESSION_KEY)
    sessionRef.current = null
    setMessages([])
    setInput('')
    setErrorMessage('')
    setStatus('connecting')
    setResetKey((current) => current + 1)
  }

  function openLiveChat() {
    setIsMenuOpen(false)
    setIsChatOpen(true)
  }

  function toggleConsultantMenu() {
    if (isChatOpen) {
      setIsChatOpen(false)
      setIsMenuOpen(false)
      return
    }

    setIsMenuOpen((current) => !current)
  }

  return (
    <div className="vnpt-chat-widget">
      {isMenuOpen && !isChatOpen && (
        <section
          className="vnpt-contact-menu"
          aria-label="Các kênh hỗ trợ VNPT"
        >
          <div className="vnpt-contact-menu-header">
            <div className="vnpt-contact-menu-profile">
              <ConsultantAvatar />
              <div>
                <strong>Trợ lý tư vấn VNPT</strong>
                <span>
                  <i className="vnpt-chat-online-dot" />
                  Sẵn sàng hỗ trợ bạn
                </span>
              </div>
            </div>

            <button
              type="button"
              className="vnpt-contact-menu-close"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Đóng bảng hỗ trợ"
            >
              ×
            </button>
          </div>

          <div className="vnpt-contact-menu-body">
            <strong className="vnpt-contact-title">
              Chúng tôi có thể hỗ trợ gì cho bạn?
            </strong>
            <p className="vnpt-contact-description">
              Trợ lý VNPT có thể tư vấn tự động hoặc kết nối bạn với nhân viên
              khi cần thiết.
            </p>

            <button
              type="button"
              className="vnpt-contact-option vnpt-live-option"
              onClick={openLiveChat}
            >
              <span className="vnpt-contact-option-icon live-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.2A7.5 7.5 0 1 1 20 11.5Z" />
                  <path d="M8 11h8M8 14h5" />
                </svg>
              </span>
              <span className="vnpt-contact-option-text">
                <strong>Chat với VNPT</strong>
                <small>Trợ lý AI hỗ trợ trước, nhân viên tiếp nhận khi cần</small>
              </span>
              <span className="vnpt-contact-arrow">›</span>
            </button>

            <a
              className="vnpt-contact-option vnpt-zalo-option"
              href={ZALO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMenuOpen(false)}
            >
              <span className="vnpt-contact-option-icon zalo-icon">
                Z
              </span>
              <span className="vnpt-contact-option-text">
                <strong>Zalo</strong>
                <small>Liên hệ qua Zalo</small>
              </span>
              <span className="vnpt-contact-arrow">›</span>
            </a>
          </div>

          <div className="vnpt-contact-menu-footer">
            Tổng đài hỗ trợ: <strong>1800 1166</strong>
          </div>
        </section>
      )}

      {isChatOpen && (
        <section
          className="vnpt-chat-panel"
          aria-label="Hộp chat hỗ trợ VNPT"
        >
          <header className="vnpt-chat-header">
            <div className="vnpt-chat-brand">
              <ConsultantAvatar />
              <div>
                <strong>Trợ lý VNPT</strong>
                <span>
                  <i className="vnpt-chat-online-dot" />
                  {getStatusText(status)}
                </span>
              </div>
            </div>

            <div className="vnpt-chat-header-actions">
              <button
                type="button"
                title="Bắt đầu hội thoại mới"
                aria-label="Bắt đầu hội thoại mới"
                onClick={handleReset}
              >
                ↻
              </button>
              <button
                type="button"
                title="Đóng hộp chat"
                aria-label="Đóng hộp chat"
                onClick={() => setIsChatOpen(false)}
              >
                ×
              </button>
            </div>
          </header>

          <div className="vnpt-chat-welcome">
            <strong>Xin chào quý khách!</strong>
            <p>
              Trợ lý AI VNPT sẽ hỗ trợ tư vấn dịch vụ, gói cước và giải đáp
              thắc mắc của bạn. Nếu cần nhân viên hỗ trợ trực tiếp, bạn chỉ
              cần yêu cầu kết nối.
            </p>
          </div>

          <div className="vnpt-chat-messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`vnpt-chat-message ${message.sender}`}
              >
                {message.sender === 'bot' && (
                  <span className="vnpt-message-avatar">VN</span>
                )}

                <div className="vnpt-message-content">
                  {message.sender === 'bot' && message.senderName && (
                    <strong className="vnpt-message-sender">
                      {message.senderName}
                    </strong>
                  )}
                  {message.text}
                </div>
              </div>
            ))}

            {status === 'bot' && messages.length > 0 && (
              <div className="vnpt-chat-system-note">
                Trợ lý VNPT đang hỗ trợ bạn. Bạn có thể yêu cầu gặp nhân viên
                  bất cứ lúc nào.
              </div>
            )}

            {status === 'waiting' && (
              <div className="vnpt-chat-system-note">
                Yêu cầu của bạn đã được chuyển đến nhân viên VNPT. Vui lòng
                chờ nhân viên tiếp nhận.
              </div>
            )}

            {status === 'closed' && (
              <div className="vnpt-chat-system-note">
                Hội thoại này đã kết thúc. Bạn có thể bắt đầu hội thoại mới
                bằng nút làm mới phía trên.
              </div>
            )}

            {status === 'error' && (
              <div className="vnpt-chat-system-note">
                {errorMessage || 'Kết nối bị gián đoạn. Vui lòng thử lại.'}
              </div>
            )}

            <div ref={messageEndRef} />
          </div>

          {messages.length === 0 && status !== 'closed' && (
            <div className="vnpt-chat-quick">
              <span className="vnpt-chat-quick-title">
                CÂU HỎI THƯỜNG GẶP
              </span>

              {QUICK_QUESTIONS.map((question) => (
                <button
                  type="button"
                  key={question}
                  disabled={status === 'connecting' || status === 'error'}
                  onClick={() => void sendMessage(question)}
                >
                  {question}
                  <span>›</span>
                </button>
              ))}
            </div>
          )}

          {errorMessage && status !== 'error' && (
            <div className="vnpt-chat-system-note">
              {errorMessage}
            </div>
          )}

          <form className="vnpt-chat-input-area" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                status === 'closed'
                  ? 'Hội thoại đã kết thúc'
                  : 'Nhập nội dung cần hỗ trợ...'
              }
              aria-label="Nội dung tin nhắn"
              maxLength={4000}
              disabled={
                status === 'connecting' ||
                status === 'closed' ||
                status === 'error' ||
                isSending
              }
            />

            <button
              type="submit"
              disabled={
                !input.trim() ||
                isSending ||
                status === 'connecting' ||
                status === 'closed' ||
                status === 'error'
              }
              aria-label="Gửi tin nhắn"
            >
              {isSending ? '…' : '➤'}
            </button>
          </form>

          <div className="vnpt-chat-footer">
            {status === 'bot'
              ? 'Trợ lý AI VNPT đang trực tuyến'
              : status === 'waiting'
                ? 'Đang chờ nhân viên VNPT tiếp nhận'
                : status === 'active'
                  ? 'Bạn đang trò chuyện trực tiếp với nhân viên VNPT'
                  : status === 'closed'
                    ? 'Hội thoại đã kết thúc · VNPT'
                    : 'Hệ thống hỗ trợ trực tuyến VNPT'}
          </div>
        </section>
      )}

      <div className="vnpt-chat-floating-actions">
        {isMenuOpen && (
          <span className="vnpt-consultant-hint">
            Bạn cần hỗ trợ?
          </span>
        )}

        <button
          type="button"
          className={`vnpt-consultant-toggle ${isMenuOpen || isChatOpen ? 'active' : ''}`}
          onClick={toggleConsultantMenu}
          aria-label={
            isMenuOpen || isChatOpen
              ? 'Đóng hỗ trợ'
              : 'Mở chuyên viên tư vấn'
          }
          aria-expanded={isMenuOpen || isChatOpen}
        >
          {isMenuOpen || isChatOpen ? (
            <span className="vnpt-consultant-x">×</span>
          ) : (
            <ConsultantAvatar />
          )}
        </button>
      </div>
    </div>
  )
}
