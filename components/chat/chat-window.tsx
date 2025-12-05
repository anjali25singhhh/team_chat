"use client"

import { useEffect, useRef, useState } from "react"
import { useChatStore, type Channel } from "@/store/chat-store"
import { MessageBubble } from "./message-bubble"
import { MessageInput } from "./message-input"
import { useAuthStore } from "@/store/auth-store"
import { useSocket } from "@/hooks/use-socket"

interface ChatWindowProps {
  channel: Channel | null
}

export function ChatWindow({ channel }: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messages = useChatStore((state) => state.messages)
  const setMessages = useChatStore((state) => state.setMessages)
  const addMessage = useChatStore((state) => state.addMessage)
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)

  const socket = useSocket()

  useEffect(() => {
    if (channel && token) {
      fetchMessages(channel.id)
    }
  }, [channel, token])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (socket && channel) {
      socket.emit("join-channel", { channelId: channel.id })

      socket.on("message:new", (message) => {
        if (message.channelId === channel.id) {
          addMessage(message)
        }
      })

      return () => {
        socket.off("message:new")
      }
    }
  }, [socket, channel, addMessage])

  const fetchMessages = async (channelId: string, page = 1) => {
    try {
      setIsLoadingMore(true)
      const response = await fetch(`/api/messages/${channelId}?page=${page}&limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        if (page === 1) {
          setMessages(data.messages)
        } else {
          setMessages([...data.messages, ...messages])
        }
        setHasMore(data.hasMore)
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error)
    } finally {
      setIsLoadingMore(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore && channel) {
      const currentPage = Math.floor(messages.length / 20) + 1
      fetchMessages(channel.id, currentPage + 1)
    }
  }

  if (!channel || !user) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center">
          <svg
            className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          <p className="text-muted-foreground text-lg">Select a channel to start chatting</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Chat Header */}
      <div className="h-16 border-b border-border px-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">#{channel.name}</h2>
          {channel.description && <p className="text-sm text-muted-foreground">{channel.description}</p>}
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0zM6 20a9 9 0 0118 0"
            />
          </svg>
          <span className="text-sm">{channel.members?.length || 0}</span>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {hasMore && messages.length > 0 && (
          <button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="w-full text-sm text-primary hover:text-primary/80 disabled:opacity-50 py-2"
          >
            {isLoadingMore ? "Loading older messages..." : "Load older messages"}
          </button>
        )}

        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble key={message.id} message={message} isOwn={message.senderId === user.id} />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <MessageInput channel={channel} socket={socket} />
    </div>
  )
}
