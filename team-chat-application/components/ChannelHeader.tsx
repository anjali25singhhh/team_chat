"use client"

import { useState } from "react"
import { Button } from "./ui/button"
import InviteUsersModal from "./InviteUsersModal"

interface Channel {
  id: number
  name: string
  description: string
  is_private: boolean
}

interface ChannelHeaderProps {
  channel: Channel
  memberCount: number
  isMember: boolean
  onJoinChannel: () => void
  onLeaveChannel: () => void
  onMembersUpdated?: () => void
}

export default function ChannelHeader({
  channel,
  memberCount,
  isMember,
  onJoinChannel,
  onLeaveChannel,
  onMembersUpdated,
}: ChannelHeaderProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false)

  return (
    <>
      <div className="border-b border-border p-4 bg-background">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xl">{channel.is_private ? "🔒" : "#"}</span>
            <div>
              <h2 className="text-lg font-semibold text-foreground">{channel.name}</h2>
              {channel.description && <p className="text-sm text-muted">{channel.description}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted">
              <span style={{ color: "black" }}>
                👥 {memberCount} member{memberCount !== 1 ? "s" : ""}
              </span>
            </div>
            {isMember ? (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setIsInviteOpen(true)}>
                  Invite Users
                </Button>
                <Button size="sm" variant="destructive" onClick={onLeaveChannel}>
                  Leave
                </Button>
              </div>
            ) : (
              <Button size="sm" onClick={onJoinChannel}>
                Join Channel
              </Button>
            )}
          </div>
        </div>
      </div>

      <InviteUsersModal
        channelId={channel.id}
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onInviteSuccess={onMembersUpdated}
      />
    </>
  )
}
