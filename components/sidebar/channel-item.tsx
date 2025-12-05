"use client"

import type { Channel } from "@/store/chat-store"

interface ChannelItemProps {
  channel: Channel
  isActive: boolean
  onSelect: () => void
}

export function ChannelItem({ channel, isActive, onSelect }: ChannelItemProps) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-4 py-2 mx-2 my-1 rounded-lg transition-colors ${
        isActive ? "bg-primary text-primary-foreground font-medium" : "text-foreground hover:bg-input"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium"># {channel.name}</span>
        {channel.members && channel.members.length > 0 && (
          <span className={`text-xs ${isActive ? "text-white/70" : "text-muted-foreground"}`}>
            ({channel.members.length})
          </span>
        )}
      </div>
      {channel.description && (
        <p className={`text-xs mt-1 ${isActive ? "text-white/60" : "text-muted-foreground"}`}>{channel.description}</p>
      )}
    </button>
  )
}
