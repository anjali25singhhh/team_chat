"use client"

import type React from "react"

import { useState } from "react"

interface Channel {
  id: number
  name: string
  description: string
  is_private: boolean
}

interface ChannelListProps {
  channels: Channel[]
  activeChannel: Channel | null
  onSelectChannel: (channel: Channel) => void
  onCreateChannel: (name: string, isPrivate: boolean) => void
}

export default function ChannelList({ channels, activeChannel, onSelectChannel, onCreateChannel }: ChannelListProps) {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [channelName, setChannelName] = useState("")
  const [isPrivate, setIsPrivate] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (channelName.trim()) {
      await onCreateChannel(channelName, isPrivate)
      setChannelName("")
      setIsPrivate(false)
      setShowCreateForm(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      {/* Create channel button */}
      <button
        onClick={() => setShowCreateForm(!showCreateForm)}
        className="w-full mb-4 py-2 px-3 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors"
      >
        + New Channel
      </button>

      {/* Create channel form */}
      {showCreateForm && (
        <form onSubmit={handleCreate} className="mb-4 p-3 bg-secondary rounded-lg">
          <input
            type="text"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            placeholder="Channel name"
            className="input-field text-sm mb-3"
            autoFocus
          />
          <label className="flex items-center gap-2 mb-3 text-sm">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-foreground">Private channel</span>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 btn-primary text-sm">
              Create
            </button>
            <button type="button" onClick={() => setShowCreateForm(false)} className="flex-1 btn-secondary text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Channel list */}
      <div className="space-y-2">
        {channels.map((channel) => (
          <button
            key={channel.id}
            onClick={() => onSelectChannel(channel)}
            className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
              activeChannel?.id === channel.id ? "channel-button-active" : "channel-button-inactive"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">{channel.is_private ? "🔒" : "#"}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{channel.name}</p>
                {channel.description && <p className="text-xs text-muted truncate">{channel.description}</p>}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
