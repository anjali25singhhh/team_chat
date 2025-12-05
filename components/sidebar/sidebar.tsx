"use client"

import { useState } from "react"
import { useAuthStore } from "@/store/auth-store"
import { ChannelList } from "./channel-list"
import { UserProfile } from "./user-profile"
import { AddChannelModal } from "../modals/add-channel-modal"

export function Sidebar() {
  const [showAddChannel, setShowAddChannel] = useState(false)
  const user = useAuthStore((state) => state.user)

  return (
    <div className="w-64 bg-muted border-r border-border flex flex-col h-full">
      {/* User Profile Section */}
      <div className="p-4 border-b border-border">{user && <UserProfile user={user} />}</div>

      {/* Channel List Header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-border">
        <h2 className="font-semibold text-foreground">Channels</h2>
        <button
          onClick={() => setShowAddChannel(true)}
          className="p-1 hover:bg-input rounded-lg text-muted-foreground hover:text-foreground transition-colors"
          title="Add channel"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Channel List */}
      <ChannelList />

      {/* Add Channel Modal */}
      <AddChannelModal open={showAddChannel} onOpenChange={setShowAddChannel} />
    </div>
  )
}
