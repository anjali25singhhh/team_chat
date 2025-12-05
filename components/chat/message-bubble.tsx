"use client"

import { formatDistanceToNow } from "date-fns"
import type { Message } from "@/store/chat-store"

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  const timestamp = new Date(message.createdAt)
  const timeString = formatDistanceToNow(timestamp, { addSuffix: true })

  return (
    <div className={`flex gap-3 ${isOwn ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
        <span className="text-primary-foreground text-xs font-semibold">
          {message.sender.name.charAt(0).toUpperCase()}
        </span>
      </div>

      {/* Message Content */}
      <div className={`max-w-xs ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
        <div className="flex items-center gap-2 mb-1">
          <p className="text-sm font-medium text-foreground">{message.sender.name}</p>
          <p className="text-xs text-muted-foreground">{timeString}</p>
        </div>
        <div
          className={`rounded-lg px-4 py-2 ${
            isOwn ? "bg-primary text-primary-foreground" : "bg-muted border border-border text-foreground"
          }`}
        >
          <p className="text-sm break-words">{message.text}</p>
        </div>
      </div>
    </div>
  )
}
