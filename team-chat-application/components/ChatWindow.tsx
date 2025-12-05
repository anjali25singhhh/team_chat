"use client"

import type React from "react"

import { useEffect, useState, useRef, useCallback } from "react"
import MessageList from "./MessageList"
import MessageInput from "./MessageInput"
import ChannelHeader from "./ChannelHeader"

interface Channel {
  id: number
  name: string
  description: string
  is_private: boolean
}

interface User {
  id: number
  username: string
  email: string
  avatar_url: string
}

interface Message {
  id: number
  channel_id: number
  user_id: number
  username: string
  avatar_url: string
  content: string
  edited_at: string | null
  is_deleted: boolean
  created_at: string
}

interface ChatWindowProps {
  channel: Channel
  user: User
  wsRef: React.MutableRefObject<any>
}

export default function ChatWindow({ channel, user, wsRef }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [typingUsers, setTypingUsers] = useState<{ id: number; username: string }[]>([])
  const [channelMembers, setChannelMembers] = useState<User[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch messages (initial or after clearing search)
  const fetchMessages = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch(
        `http://localhost:5000/api/channels/${channel.id}/messages?page=0&limit=50`,
      )
      if (!response.ok) {
        setMessages([])
        return
      }
      const data = await response.json()
      setMessages(data.messages || [])
    } catch (err) {
      console.error("Fetch messages error:", err)
      setMessages([])
    } finally {
      setLoading(false)
    }
  }, [channel.id])

  // Initial load and WebSocket join/leave when channel changes
  useEffect(() => {
    // Load recent messages
    fetchMessages()

    // Reset search state when switching channels
    setIsSearching(false)
    setSearchQuery("")

    // Join channel via WebSocket
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "JOIN_CHANNEL",
          channelId: channel.id,
          userId: user.id,
        }),
      )
    }

    return () => {
      // Leave channel via WebSocket
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "LEAVE_CHANNEL",
            channelId: channel.id,
            userId: user.id,
          }),
        )
      }
    }
  }, [channel.id, user.id, wsRef, fetchMessages])

  // Fetch channel members
  const fetchMembers = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/channels/${channel.id}/members`)
      const data = await response.json()
      setChannelMembers(data)
    } catch (err) {
      console.error("Fetch members error:", err)
    }
  }, [channel.id])

  useEffect(() => {
    fetchMembers()
  }, [fetchMembers])

  // Setup WebSocket message listener
  useEffect(() => {
    if (!wsRef.current) return

    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data)

      switch (data.type) {
        case "NEW_MESSAGE":
          if (data.message.channel_id === channel.id) {
            setMessages((prev) => [...prev, data.message])
          }
          break

        case "MESSAGE_DELETED":
          if (data.type === "MESSAGE_DELETED") {
            setMessages((prev) => prev.map((msg) => (msg.id === data.messageId ? { ...msg, is_deleted: true } : msg)))
          }
          break

        case "MESSAGE_EDITED":
          if (data.message.channel_id === channel.id) {
            setMessages((prev) => prev.map((msg) => (msg.id === data.message.id ? data.message : msg)))
          }
          break

        case "TYPING":
          if (data.userId !== user.id) {
            setTypingUsers((prev) => {
              if (prev.some((u) => u.id === data.userId)) return prev
              return [...prev, { id: data.userId, username: data.username || "Someone" }]
            })
          }
          break

        case "STOP_TYPING":
          setTypingUsers((prev) => prev.filter((u) => u.id !== data.userId))
          break
      }
    }

    wsRef.current.addEventListener("message", handleMessage)
    return () => wsRef.current?.removeEventListener("message", handleMessage)
  }, [channel.id, user.id, wsRef])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Handle send message
  const handleSendMessage = useCallback(
    (content: string) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "SEND_MESSAGE",
            channelId: channel.id,
            userId: user.id,
            content,
          }),
        )
      }
    },
    [channel.id, user.id, wsRef],
  )

  // Handle join/leave channel actions
  const handleJoinChannel = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/channels/${channel.id}/join`, {
        method: "POST",
        credentials: "include",
      })
      if (res.ok) {
        await fetchMembers()
      }
    } catch (err) {
      console.error("Join channel error:", err)
    }
  }, [channel.id, fetchMembers])

  const handleLeaveChannel = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/channels/${channel.id}/leave`, {
        method: "POST",
        credentials: "include",
      })
      if (res.ok) {
        await fetchMembers()
      }
    } catch (err) {
      console.error("Leave channel error:", err)
    }
  }, [channel.id, fetchMembers])

  // Handle typing
  const handleTyping = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "TYPING",
          channelId: channel.id,
          userId: user.id,
          username: user.username,
        }),
      )

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }

      // Set new timeout to stop typing
      typingTimeoutRef.current = setTimeout(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "STOP_TYPING",
              channelId: channel.id,
              userId: user.id,
            }),
          )
        }
      }, 3000)
    }
  }, [channel.id, user.id, wsRef])

  // Handle message deletion
  const handleDeleteMessage = useCallback(
    async (messageId: number) => {
      try {
        await fetch(`http://localhost:5000/api/messages/${messageId}`, {
          method: "DELETE",
          credentials: "include",
        })

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "DELETE_MESSAGE",
              messageId,
              channelId: channel.id,
            }),
          )
        }
      } catch (err) {
        console.error("Delete message error:", err)
      }
    },
    [channel.id, wsRef],
  )

  // Handle message editing
  const handleEditMessage = useCallback(
    async (messageId: number, newContent: string) => {
      try {
        await fetch(`http://localhost:5000/api/messages/${messageId}`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: newContent }),
        })

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "EDIT_MESSAGE",
              messageId,
              channelId: channel.id,
              content: newContent,
            }),
          )
        }
      } catch (err) {
        console.error("Edit message error:", err)
      }
    },
    [channel.id, wsRef],
  )

  // Search messages in this channel
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const query = searchQuery.trim()
    if (!query) {
      // Clear search: reload recent messages
      setIsSearching(false)
      await fetchMessages()
      return
    }

    setIsSearching(true)
    setLoading(true)
    try {
      const res = await fetch(
        `http://localhost:5000/api/channels/${channel.id}/messages/search?query=${encodeURIComponent(query)}`,
      )
      if (!res.ok) {
        setMessages([])
        return
      }
      const data = await res.json()
      setMessages(data || [])
    } catch (err) {
      console.error("Search messages error:", err)
      setMessages([])
    } finally {
      setLoading(false)
    }
  }

  const handleClearSearch = async () => {
    setSearchQuery("")
    setIsSearching(false)
    await fetchMessages()
  }

  const isMember = channelMembers.some((m) => m.id === user.id)

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <ChannelHeader
        channel={channel}
        memberCount={channelMembers.length}
        isMember={isMember}
        onJoinChannel={handleJoinChannel}
        onLeaveChannel={handleLeaveChannel}
        onMembersUpdated={fetchMembers}
      />

      {/* Search bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="border-b border-border px-4 py-2 bg-background/80 flex items-center gap-2"
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search messages in this channel..."
          className="input-field text-sm flex-1"
        />
        {isSearching && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="btn-secondary text-xs px-3 py-1 whitespace-nowrap"
          >
            Clear
          </button>
        )}
        <button type="submit" className="btn-primary text-xs px-3 py-1 whitespace-nowrap">
          Search
        </button>
      </form>

      {/* Messages */}
      <MessageList
        messages={messages}
        currentUser={user}
        loading={loading}
        onDeleteMessage={handleDeleteMessage}
        onEditMessage={handleEditMessage}
        typingUsers={typingUsers}
      />

      {/* Typing indicator and messages end ref */}
      <div ref={messagesEndRef} />

      {/* Message input */}
      <MessageInput onSendMessage={handleSendMessage} onTyping={handleTyping} />
    </div>
  )
}
