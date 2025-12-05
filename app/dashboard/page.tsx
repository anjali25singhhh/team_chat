"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/store/auth-store"
import { DashboardLayout } from "@/layouts/dashboard-layout"

export default function DashboardPage() {
  const router = useRouter()
  const token = useAuthStore((state) => state.token)
  const isLoading = useAuthStore((state) => state.isLoading)

  useEffect(() => {
    useAuthStore.getState().checkAuth()
  }, [])

  useEffect(() => {
    if (!isLoading && !token) {
      router.push("/login")
    }
  }, [token, isLoading, router])

  if (isLoading || !token) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return <DashboardLayout />
}
