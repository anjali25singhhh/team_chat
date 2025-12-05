"use client"

import { useState } from "react"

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

interface User {
  id: number
  username: string
  email: string
  avatar_url: string
}

interface TypingUser {
  id: number
  username: string
}

interface MessageListProps {
  messages: Message[]
  currentUser: User
  loading: boolean
  onDeleteMessage: (messageId: number) => void
  onEditMessage: (messageId: number, content: string) => void
  typingUsers: TypingUser[]
}

export default function MessageList({
  messages,
  currentUser,
  loading,
  onDeleteMessage,
  onEditMessage,
  typingUsers,
}: MessageListProps) {
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null)
  const [editContent, setEditContent] = useState("")

  const handleEditClick = (message: Message) => {
    setEditingMessageId(message.id)
    setEditContent(message.content)
  }

  const handleEditSave = () => {
    if (editingMessageId && editContent.trim()) {
      onEditMessage(editingMessageId, editContent)
      setEditingMessageId(null)
      setEditContent("")
    }
  }

  const formatTimestamp = (isoString: string) => {
    const date = new Date(isoString)
    return date.toLocaleString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-full text-muted">
          <p>No messages yet. Start the conversation!</p>
        </div>
      ) : (
        messages.map((message) => {
          const isOwn = message.user_id === currentUser.id

          return (
            <div
              key={message.id}
              className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`flex gap-3 group p-2 rounded-lg transition-colors max-w-[75%] ${
                  isOwn ? "flex-row-reverse" : "flex-row"
                }`}
              >
                {/* Avatar */}
                <img
                  src={message.avatar_url || "/placeholder.svg"}
                  alt={message.username}
                  className="user-avatar flex-shrink-0"
                />

                {/* Message content */}
                <div className={`flex-1 min-w-0 ${isOwn ? "text-right" : "text-left"}`}>
                  {/* Header */}
                  <div
                    className={`flex items-baseline gap-2 ${
                      isOwn ? "justify-end flex-row-reverse" : "justify-start"
                    }`}
                  >
                    <span className="font-semibold text-foreground">{message.username}</span>
                    <span className="text-xs text-foreground">
                      {formatTimestamp(message.created_at)}
                    </span>
                    {message.edited_at && (
                      <span className="text-xs text-muted italic">(edited)</span>
                    )}
                  </div>

                  {/* Message body */}
                  {message.is_deleted ? (
                    <p className="text-sm text-foreground italic mt-1">This message was deleted</p>
                  ) : editingMessageId === message.id ? (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="input-field flex-1"
                        autoFocus
                      />
                      <button onClick={handleEditSave} className="px-3 py-1 btn-primary text-sm">
                        Save
                      </button>
                      <button
                        onClick={() => setEditingMessageId(null)}
                        className="px-3 py-1 btn-secondary text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <p className="text-foreground mt-1 break-words">{message.content}</p>
                  )}
                </div>

                {/* Actions (show on hover, only for own messages) */}
                {isOwn && !message.is_deleted && (
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 flex-shrink-0 self-start">
                    <button
                      onClick={() => handleEditClick(message)}
                      className="text-xs text-primary hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDeleteMessage(message.id)}
                      className="text-xs text-destructive hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })
      )}

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="flex justify-start mt-2">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-secondary">
            <span className="text-sm text-foreground">
              {typingUsers.length === 1
                ? `${typingUsers[0].username} is typing...`
                : `${typingUsers.length} users are typing...`}
            </span>
            <div className="typing-indicator">
              <div className="typing-dot"></div>
              <div className="typing-dot animation-delay-100"></div>
              <div className="typing-dot animation-delay-200"></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
