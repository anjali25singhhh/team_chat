"use client"

import type React from "react"

import { useState } from "react"

interface MessageInputProps {
  onSendMessage: (content: string) => void
  onTyping: () => void
}

export default function MessageInput({ onSendMessage, onTyping }: MessageInputProps) {
  const [message, setMessage] = useState("")

  const handleSend = () => {
    if (message.trim()) {
      onSendMessage(message)
      setMessage("")
    }
  }

  const handleAddEmoji = (emoji: string) => {
    setMessage((prev) => prev + emoji)
    onTyping()
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value)
    onTyping()
  }

  return (
    <div className="border-t border-border p-4 bg-background">
      <div className="flex flex-col gap-2">
        <div className="flex gap-3 items-end">
          <textarea
            value={message}
            onChange={handleChange}
            onKeyPress={handleKeyPress}
            placeholder="Type a message... (Shift+Enter for new line)"
            className="input-field flex-1 resize-none max-h-32"
            rows={3}
          />
          <button
            onClick={handleSend}
            disabled={!message.trim()}
            className="btn-primary flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
        {/* Simple emoji picker */}
        <div className="flex items-center gap-2 text-xl">
          <span className="text-xs text-muted mr-2">Quick emoji:</span>
          {["😀", "😂", "😍", "👍", "🎉", "🙏"].map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleAddEmoji(emoji)}
              className="hover:scale-110 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
