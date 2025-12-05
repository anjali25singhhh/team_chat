import { create } from "zustand"
import { persist } from "zustand/middleware"

interface User {
  id: string
  email: string
  name: string
  avatar?: string
}

interface AuthStore {
  token: string | null
  user: User | null
  isLoading: boolean
  error: string | null
  setToken: (token: string | null) => void
  setUser: (user: User | null) => void
  setError: (error: string | null) => void
  checkAuth: () => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isLoading: true,
      error: null,

      setToken: (token) => set({ token }),
      setUser: (user) => set({ user }),
      setError: (error) => set({ error }),

      checkAuth: async () => {
        try {
          const token = localStorage.getItem("auth_token")
          const userStr = localStorage.getItem("user")

          if (token && userStr) {
            set({ token, user: JSON.parse(userStr), isLoading: false })
          } else {
            set({ isLoading: false })
          }
        } catch (error) {
          set({ isLoading: false, error: "Auth check failed" })
        }
      },

      logout: () => {
        localStorage.removeItem("auth_token")
        localStorage.removeItem("user")
        set({ token: null, user: null, error: null })
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        token: state.token,
        user: state.user,
      }),
    },
  ),
)
