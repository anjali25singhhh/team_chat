"use client"

interface User {
  id: number
  username: string
  email: string
  avatar_url: string
}

interface UserPresenceProps {
  onlineUsers: User[]
  user: User
}

export default function UserPresence({ onlineUsers, user }: UserPresenceProps) {
  return (
    <div className="p-4">
      <h3 className="text-xs font-semibold uppercase text-muted mb-3">Online</h3>
      <div className="space-y-2">
        {onlineUsers.length === 0 ? (
          <p className="text-xs text-muted">No one online</p>
        ) : (
          onlineUsers.map((onlineUser) => (
            <div
              key={onlineUser.id}
              className="flex items-center gap-2 p-2 rounded-lg hover:bg-secondary cursor-pointer transition-colors"
            >
              <div className="relative">
                <img
                  src={onlineUser.avatar_url || "/placeholder.svg"}
                  alt={onlineUser.username}
                  className="user-avatar"
                />
                <div className="status-online absolute bottom-0 right-0 border-2 border-white"></div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{onlineUser.username}</p>
                {onlineUser.id === user.id && <p className="text-xs text-muted">You</p>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
