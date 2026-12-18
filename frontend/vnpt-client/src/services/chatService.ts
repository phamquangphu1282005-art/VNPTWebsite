import {
  HubConnectionBuilder,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr'

const API_URL = 'http://localhost:5054/api/chat'
const HUB_URL = 'http://localhost:5054/hubs/chat'

export interface VisitorChatSession {
  conversationId: string
  visitorToken: string
}

export interface ChatMessage {
  chatMessageId: number
  conversationId: string
  senderType: 'Visitor' | 'Staff' | 'System' | string
  senderName?: string
  staffAccountId?: number | null
  content: string
  sentAt: string
}

export interface VisitorMessagesResponse {
  success: boolean
  conversationId: string
  status: string
  messages: ChatMessage[]
}

export interface StaffMessagesResponse {
  success: boolean
  conversationId: string
  messages: ChatMessage[]
}

export interface StaffConversation {
  conversationId: string
  status: 'Waiting' | 'Active' | 'Closed' | string
  createdAt: string
  lastMessageAt: string
  closedAt: string | null
  assignedStaffAccountId: number | null
  assignedStaffName: string | null
  isAssignedToMe: boolean
  lastMessage: string | null
  lastSenderType: string | null
}

export interface StaffConversationListResponse {
  success: boolean
  items: StaffConversation[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  statistics: {
    waitingCount: number
    activeCount: number
  }
}
export interface ClaimNextConversationResponse {
  success: boolean
  message: string
  data: {
    conversationId: string
    status: string
    createdAt: string
    lastMessageAt: string
    assignedStaffAccountId: number
    assignedStaffName: string | null
  } | null
}

export interface ReleaseConversationResponse {
  success: boolean
  message: string
  data: {
    conversationId: string
    status: string
    assignedStaffAccountId: number | null
    assignedStaffName: string | null
    lastMessage: string
    lastMessageAt: string
  }
}
interface CreateConversationResponse {
  success: boolean
  conversationId: string
  visitorToken: string
  status: string
  createdAt: string
}

interface SendMessageResponse {
  success: boolean
  message: ChatMessage
}

interface ApiError {
  message?: string
  title?: string
}

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null) as
    | (T & ApiError)
    | null

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.title ||
      `Yêu cầu thất bại (${response.status}).`,
    )
  }

  if (data === null) {
    throw new Error('Máy chủ trả về dữ liệu không hợp lệ.')
  }

  return data as T
}

function visitorHeaders(visitorToken: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'X-Chat-Token': visitorToken,
  }
}

function staffHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

// =========================
// KHÁCH HÀNG
// =========================

export async function createVisitorConversation(): Promise<VisitorChatSession> {
  const response = await fetch(`${API_URL}/conversations`, {
    method: 'POST',
  })

  const data = await readResponse<CreateConversationResponse>(response)

  return {
    conversationId: data.conversationId,
    visitorToken: data.visitorToken,
  }
}

export async function getVisitorMessages(
  session: VisitorChatSession,
): Promise<VisitorMessagesResponse> {
  const response = await fetch(
    `${API_URL}/conversations/${encodeURIComponent(session.conversationId)}/messages`,
    {
      headers: visitorHeaders(session.visitorToken),
    },
  )

  return readResponse<VisitorMessagesResponse>(response)
}

export async function sendVisitorMessage(
  session: VisitorChatSession,
  content: string,
): Promise<ChatMessage> {
  const response = await fetch(
    `${API_URL}/conversations/${encodeURIComponent(session.conversationId)}/messages`,
    {
      method: 'POST',
      headers: visitorHeaders(session.visitorToken),
      body: JSON.stringify({ content }),
    },
  )

  const data = await readResponse<SendMessageResponse>(response)
  return data.message
}

export function createVisitorHubConnection(
  session: VisitorChatSession,
): HubConnection {
  const query = new URLSearchParams({
    conversationId: session.conversationId,
    visitorToken: session.visitorToken,
  })

  return new HubConnectionBuilder()
    .withUrl(`${HUB_URL}?${query.toString()}`)
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build()
}

// =========================
// NHÂN VIÊN
// =========================

export async function getStaffConversations(
  token: string,
  options?: {
    status?: string
    keyword?: string
    page?: number
    pageSize?: number
  },
): Promise<StaffConversationListResponse> {
  const query = new URLSearchParams()

  if (options?.status) query.set('status', options.status)
  if (options?.keyword) query.set('keyword', options.keyword)
  if (options?.page) query.set('page', String(options.page))
  if (options?.pageSize) query.set('pageSize', String(options.pageSize))

  const suffix = query.size > 0 ? `?${query.toString()}` : ''

  const response = await fetch(
    `${API_URL}/staff/conversations${suffix}`,
    {
      headers: staffHeaders(token),
    },
  )

  return readResponse<StaffConversationListResponse>(response)
}

export async function getStaffMessages(
  token: string,
  conversationId: string,
): Promise<StaffMessagesResponse> {
  const response = await fetch(
    `${API_URL}/staff/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      headers: staffHeaders(token),
    },
  )

  return readResponse<StaffMessagesResponse>(response)
}

export async function sendStaffMessage(
  token: string,
  conversationId: string,
  content: string,
): Promise<ChatMessage> {
  const response = await fetch(
    `${API_URL}/staff/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: 'POST',
      headers: staffHeaders(token),
      body: JSON.stringify({ content }),
    },
  )

  const data = await readResponse<SendMessageResponse>(response)
  return data.message
}

export async function closeStaffConversation(
  token: string,
  conversationId: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/staff/conversations/${encodeURIComponent(conversationId)}/close`,
    {
      method: 'PUT',
      headers: staffHeaders(token),
    },
  )

  await readResponse<{ success: boolean }>(response)
}

export function createStaffHubConnection(token: string): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(HUB_URL, {
      accessTokenFactory: () => token,
    })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build()
}
// Nhân viên nhận khách đang chờ lâu nhất.
export async function claimNextStaffConversation(
  token: string,
): Promise<ClaimNextConversationResponse> {
  const response = await fetch(
    `${API_URL}/staff/conversations/claim-next`,
    {
      method: 'POST',
      headers: staffHeaders(token),
    },
  )

  return readResponse<ClaimNextConversationResponse>(response)
}

// Nhân viên bàn giao hội thoại về hàng đợi.
export async function releaseStaffConversation(
  token: string,
  conversationId: string,
): Promise<ReleaseConversationResponse> {
  const response = await fetch(
    `${API_URL}/staff/conversations/${encodeURIComponent(conversationId)}/release`,
    {
      method: 'POST',
      headers: staffHeaders(token),
    },
  )

  return readResponse<ReleaseConversationResponse>(response)
}
// =========================
// PHÂN CÔNG LIVE CHAT
// =========================

export interface AssignableChatStaff {
  staffAccountId: number
  fullName: string
  roleCode: string
  roleName: string
}

interface AssignableStaffResponse {
  success: boolean
  items: AssignableChatStaff[]
}

interface AssignConversationResponse {
  success: boolean
  message: string
  data: {
    conversationId: string
    assignedStaffAccountId: number | null
    assignedStaffName: string | null
    status: string
  }
}

export async function getAssignableStaff(
  token: string,
): Promise<AssignableChatStaff[]> {
  const response = await fetch(
    `${API_URL}/staff/assignable-staff`,
    {
      headers: staffHeaders(token),
    },
  )

  const data = await readResponse<AssignableStaffResponse>(response)
  return data.items ?? []
}

export async function assignStaffConversation(
  token: string,
  conversationId: string,
  staffAccountId: number | null,
): Promise<AssignConversationResponse> {
  const response = await fetch(
    `${API_URL}/staff/conversations/${encodeURIComponent(conversationId)}/assign`,
    {
      method: 'PUT',
      headers: staffHeaders(token),
      body: JSON.stringify({ staffAccountId }),
    },
  )

  return readResponse<AssignConversationResponse>(response)
}

// =========================
// CHATBOT TU VAN - LUU LEAD
// =========================

export interface SaveChatLeadRequest {
  fullName?: string
  phoneNumber?: string
  serviceId?: number
  selectedPackageId?: number
  usagePurpose?: string
  budgetRange?: string
  installationAddress?: string
  preferredInstallationTime?: string
  preferences?: string
  customerNote?: string
  contactMethod?: string
  chatbotSummary?: string
}

export async function saveVisitorLead(
  session: VisitorChatSession,
  lead: SaveChatLeadRequest,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/conversations/${encodeURIComponent(session.conversationId)}/lead`,
    {
      method: 'POST',
      headers: visitorHeaders(session.visitorToken),
      body: JSON.stringify(lead),
    },
  )

  await readResponse<{
    success: boolean
    message: string
    data: unknown
  }>(response)
}
