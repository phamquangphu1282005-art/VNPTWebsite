
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react'
import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'

export interface AdminStaff {
  staffAccountId: number
  username: string
  fullName: string
  email: string
  roleCode: string
  roleName: string
  mustChangePassword: boolean
}

interface AuthContextType {
  staff: AdminStaff | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  changePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) => Promise<void>
  logout: () => void
}

interface LoginResponse {
  accessToken: string
  staff: AdminStaff
  message?: string
}

interface ChangePasswordResponse {
  success: boolean
  message: string
  mustChangePassword: boolean
  accessToken: string
}

interface Session {
  token: string
  staff: AdminStaff
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const STORAGE_KEY = 'vnpt_admin_session'
const API_URL = 'http://localhost:5054/api/auth'

const ALLOWED_ROLES = ['ADMIN', 'MANAGER', 'EMPLOYEE']

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) as Session : null
    } catch {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
  })

  async function login(username: string, password: string) {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(
        data?.message ||
        data?.title ||
        'Tên đăng nhập hoặc mật khẩu không chính xác.',
      )
    }

    const result = data as LoginResponse

    if (!result.accessToken || !result.staff) {
      throw new Error('Phản hồi đăng nhập không hợp lệ.')
    }

    if (!ALLOWED_ROLES.includes(result.staff.roleCode)) {
      throw new Error('Tài khoản chưa được cấp quyền truy cập hệ thống.')
    }

    const newSession: Session = {
      token: result.accessToken,
      staff: result.staff,
    }

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newSession))
    setSession(newSession)
  }

  async function changePassword(
    currentPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) {
    if (!session?.token) {
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
    }

    const response = await fetch(`${API_URL}/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(
        data?.message ||
        data?.title ||
        'Không thể đổi mật khẩu.',
      )
    }

    const result = data as ChangePasswordResponse

    if (!result.accessToken) {
      throw new Error('Máy chủ chưa trả về phiên đăng nhập mới.')
    }

    const updatedSession: Session = {
      token: result.accessToken,
      staff: {
        ...session.staff,
        mustChangePassword: false,
      },
    }

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSession))
    setSession(updatedSession)
  }

  function logout() {
    sessionStorage.removeItem(STORAGE_KEY)
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        staff: session?.staff ?? null,
        token: session?.token ?? null,
        login,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider.')
  }

  return context
}

interface ProtectedRouteProps {
  allowedRoles?: string[]
}

function getHomePath(roleCode: string) {
  switch (roleCode) {
    case 'ADMIN':
      return '/quan-tri'
    case 'MANAGER':
      return '/quan-tri'
    case 'EMPLOYEE':
      return '/nhan-vien'
    default:
      return '/'
  }
}

export function ProtectedRoute({
  allowedRoles = ['ADMIN'],
}: ProtectedRouteProps) {
  const { staff, token } = useAuth()
  const location = useLocation()

  if (!token || !staff) {
    return <Navigate to="/quan-tri/dang-nhap" replace />
  }

  if (
    staff.mustChangePassword &&
    location.pathname !== '/doi-mat-khau'
  ) {
    return <Navigate to="/doi-mat-khau" replace />
  }

  if (!ALLOWED_ROLES.includes(staff.roleCode)) {
    return <Navigate to="/" replace />
  }

  if (!allowedRoles.includes(staff.roleCode)) {
    return <Navigate to={getHomePath(staff.roleCode)} replace />
  }

  if (
    !staff.mustChangePassword &&
    location.pathname === '/doi-mat-khau'
  ) {
    return <Navigate to={getHomePath(staff.roleCode)} replace />
  }

  return <Outlet />
}
