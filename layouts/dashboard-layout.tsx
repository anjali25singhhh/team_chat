"use client"

import { Sidebar } from "@/components/sidebar/sidebar"
import { ChatWindow } from "@/components/chat/chat-window"
import { useChatStore } from "@/store/chat-store"
import { useSocket } from "@/hooks/use-socket"
import { useEffect } from "react"

export function DashboardLayout() {
  const currentChannelId = useChatStore((state) => state.currentChannelId)
  const channels = useChatStore((state) => state.channels)
  const setOnlineUsers = useChatStore((state) => state.setOnlineUsers)
  const addOnlineUser = useChatStore((state) => state.addOnlineUser)
  const removeOnlineUser = useChatStore((state) => state.removeOnlineUser)

  const socket = useSocket()

  useEffect(() => {
    if (socket) {
      socket.on("presence:update", (users) => {
        setOnlineUsers(users)
      })

      socket.on("user:online", (user) => {
        addOnlineUser(user)
      })

      socket.on("user:offline", (userId) => {
        removeOnlineUser(userId)
      })

      return () => {
        socket.off("presence:update")
        socket.off("user:online")
        socket.off("user:offline")
      }
    }
  }, [socket, setOnlineUsers, addOnlineUser, removeOnlineUser])

  const currentChannel = channels.find((c) => c.id === currentChannelId) || null

  return (
    <div className="flex h-full">
      <Sidebar />
      <ChatWindow channel={currentChannel} />
    </div>
  )
}
