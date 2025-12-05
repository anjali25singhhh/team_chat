"use client"

import type React from "react"

import { useState } from "react"
import { useAuthStore } from "@/store/auth-store"
import { useChatStore, type Channel } from "@/store/chat-store"
import type { Socket } from "socket.io-client"

interface MessageInputProps {
  channel: Channel
  socket: Socket | null
}

export function MessageInput({ channel, socket }: MessageInputProps) {
  const [message, setMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const addMessage = useChatStore((state) => state.addMessage)

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || !user || !token) return

    setIsLoading(true)

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          channelId: channel.id,
          text: message.trim(),
        }),
      })

      if (response.ok) {
        const newMessage = await response.json()
        addMessage(newMessage)

        if (socket) {
          socket.emit("message:send", newMessage)
        }

        setMessage("")
      }
    } catch (error) {
      console.error("Failed to send message:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSendMessage} className="border-t border-border px-6 py-4 bg-muted">
      <div className="flex gap-3">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          disabled={isLoading}
          className="flex-1 px-4 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isLoading || !message.trim()}
          className="px-6 py-2 bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-semibold rounded-lg transition-colors"
        >
          {isLoading ? "Sending..." : "Send"}
        </button>
      </div>
    </form>
  )
}
