"use client"

import { useEffect, useState, useRef } from "react"
import ChannelList from "./ChannelList"
import ChatWindow from "./ChatWindow"
import UserPresence from "./UserPresence"

interface User {
  id: number
  username: string
  email: string
  avatar_url: string
}

interface Channel {
  id: number
  name: string
  description: string
  is_private: boolean
}

export default function ChatApp({ user, setUser }: { user: User; setUser: (u: any) => void }) {
  const [channels, setChannels] = useState<Channel[]>([])
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null)
  const [onlineUsers, setOnlineUsers] = useState<User[]>([])
  const wsRef = useRef<any>(null)

  // Fetch channels on mount
  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/channels")
        const data = await response.json()
        setChannels(data)
        if (data.length > 0) {
          setActiveChannel(data[0])
        }
      } catch (err) {
        console.error("Fetch channels error:", err)
      }
    }

    fetchChannels()
  }, [])

  // Setup WebSocket connection and presence handling
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    wsRef.current = new WebSocket(`${protocol}//localhost:5000`)

    wsRef.current.onopen = async () => {
      console.log("WebSocket connected")

      // 1) Notify server this user is online (real-time)
      wsRef.current.send(
        JSON.stringify({
          type: "USER_ONLINE",
          userId: user.id,
        }),
      )

      // 2) Load currently online users from the backend (for Slack-like initial state)
      try {
        const res = await fetch("http://localhost:5000/api/presence/online", {
          credentials: "include",
        })
        if (res.ok) {
          const data = await res.json()
          setOnlineUsers(data)
        }
      } catch (err) {
        console.error("Fetch online users error:", err)
      }
    }

    wsRef.current.onmessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data)

      if (data.type === "USER_ONLINE") {
        setOnlineUsers((prev) => {
          const exists = prev.find((u) => u.id === data.user.id)
          return exists ? prev : [...prev, data.user]
        })
      } else if (data.type === "USER_OFFLINE") {
        setOnlineUsers((prev) => prev.filter((u) => u.id !== data.userId))
      }
    }

    return () => {
      if (wsRef.current) {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "USER_OFFLINE",
              userId: user.id,
            }),
          )
        }
        wsRef.current.close()
      }
    }
  }, [user.id])

  // Handle logout
  const handleLogout = async () => {
    try {
      await fetch("http://localhost:5000/api/auth/logout", {
        method: "POST",
        credentials: "include",
      })
      setUser(null)
    } catch (err) {
      console.error("Logout error:", err)
    }
  }

  // Handle create channel
  const handleCreateChannel = async (channelName: string, isPrivate: boolean) => {
    try {
      const response = await fetch("http://localhost:5000/api/channels", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: channelName,
          description: "",
          is_private: isPrivate,
        }),
      })

      if (response.ok) {
        const newChannel = await response.json()
        setChannels([...channels, newChannel])
      }
    } catch (err) {
      console.error("Create channel error:", err)
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar-bg border-r border-border flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border">
          <h1 className="text-xl font-bold text-foreground">TeamChat</h1>
          <p className="text-xs text-muted mt-1">{user.username}</p>
        </div>

        {/* Channel list */}
        <ChannelList
          channels={channels}
          activeChannel={activeChannel}
          onSelectChannel={setActiveChannel}
          onCreateChannel={handleCreateChannel}
        />

        {/* Online users */}
        <div className="mt-auto border-t border-border">
          <UserPresence onlineUsers={onlineUsers} user={user} />
        </div>

        {/* Logout button */}
        <div className="p-4 border-t border-border">
          <button onClick={handleLogout} className="w-full btn-secondary text-sm">
            Logout
          </button>
        </div>
      </aside>

      {/* Main chat area */}
      {activeChannel ? (
        <ChatWindow channel={activeChannel} user={user} wsRef={wsRef} />
      ) : (
        <div className="flex-1 flex items-center justify-center text-muted">
          <p>Select a channel to start chatting</p>
        </div>
      )}
    </div>
  )
}
