"use client"

import { useEffect } from "react"
import { useChatStore } from "@/store/chat-store"
import { ChannelItem } from "./channel-item"

export function ChannelList() {
  const channels = useChatStore((state) => state.channels)
  const currentChannelId = useChatStore((state) => state.currentChannelId)
  const setChannels = useChatStore((state) => state.setChannels)
  const isLoading = useChatStore((state) => state.isLoadingChannels)

  useEffect(() => {
    fetchChannels()
  }, [])

  const fetchChannels = async () => {
    try {
      useChatStore.getState().setIsLoadingChannels(true)
      const token = localStorage.getItem("auth_token")
      const response = await fetch("/api/channels", {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setChannels(data)
      }
    } catch (error) {
      console.error("Failed to fetch channels:", error)
    } finally {
      useChatStore.getState().setIsLoadingChannels(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {isLoading ? (
        <div className="px-4 py-8 text-center">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : channels.length === 0 ? (
        <div className="px-4 py-8 text-center text-color-text-secondary text-sm">
          <p>No channels yet</p>
          <p className="text-xs mt-1">Create one to get started</p>
        </div>
      ) : (
        channels.map((channel) => (
          <ChannelItem
            key={channel.id}
            channel={channel}
            isActive={channel.id === currentChannelId}
            onSelect={() => useChatStore.getState().setCurrentChannel(channel.id)}
          />
        ))
      )}
    </div>
  )
}
