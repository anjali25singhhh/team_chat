"use client"

import { useState, useEffect } from "react"
import { Button } from "./ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Checkbox } from "./ui/checkbox"
import { ScrollArea } from "./ui/scroll-area"
import { useToast } from "./ui/use-toast"

interface User {
  id: number
  username: string
  email: string
  avatar_url: string
}

interface InviteUsersModalProps {
  channelId: number
  isOpen: boolean
  onClose: () => void
  onInviteSuccess?: () => void
}

export default function InviteUsersModal({ channelId, isOpen, onClose, onInviteSuccess }: InviteUsersModalProps) {
  const [users, setUsers] = useState<User[]>([])
  const [channelMembers, setChannelMembers] = useState<number[]>([])
  const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const { toast } = useToast()

  // Fetch all users and channel members
  useEffect(() => {
    if (!isOpen) return

    const fetchData = async () => {
      try {
        // Fetch all users
        const usersRes = await fetch("http://localhost:5000/api/users", {
          credentials: "include",
        })
        const usersData = await usersRes.json()
        setUsers(usersData || [])

        // Fetch channel members
        const membersRes = await fetch(`http://localhost:5000/api/channels/${channelId}/members`, {
          credentials: "include",
        })
        const membersData = await membersRes.json()
        setChannelMembers(membersData.map((m: User) => m.id))
      } catch (err) {
        console.error("Failed to fetch users:", err)
        toast({
          title: "Error",
          description: "Failed to load users",
          variant: "destructive",
        })
      }
    }

    fetchData()
  }, [isOpen, channelId, toast])

  // Filter users - exclude those already in channel
  const availableUsers = users.filter((user) => !channelMembers.includes(user.id))

  // Search filtered users
  const filteredUsers = availableUsers.filter(
    (user) =>
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Handle user selection
  const toggleUser = (userId: number) => {
    const newSelected = new Set(selectedUsers)
    if (newSelected.has(userId)) {
      newSelected.delete(userId)
    } else {
      newSelected.add(userId)
    }
    setSelectedUsers(newSelected)
  }

  // Send invitations
  const handleInvite = async () => {
    if (selectedUsers.size === 0) {
      toast({
        title: "No users selected",
        description: "Please select at least one user to invite",
      })
      return
    }

    setLoading(true)
    try {
      const invitePromises = Array.from(selectedUsers).map((userId) =>
        fetch(`http://localhost:5000/api/channels/${channelId}/add-member`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }),
      )

      const responses = await Promise.all(invitePromises)
      const allSuccess = responses.every((res) => res.ok)

      if (allSuccess) {
        toast({
          title: "Success",
          description: `Invited ${selectedUsers.size} user${selectedUsers.size !== 1 ? "s" : ""} to the channel`,
        })
        setSelectedUsers(new Set())
        setSearchTerm("")
        onInviteSuccess?.()
        onClose()
      } else {
        toast({
          title: "Partial success",
          description: "Some users could not be invited",
          variant: "destructive",
        })
      }
    } catch (err) {
      console.error("Failed to invite users:", err)
      toast({
        title: "Error",
        description: "Failed to invite users",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Invite Users to Channel</DialogTitle>
          <DialogDescription>Select users to add to this channel</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search input */}
          <div className="space-y-2">
            <Label htmlFor="search">Search users</Label>
            <Input
              id="search"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Users list */}
          {filteredUsers.length > 0 ? (
            <ScrollArea className="border rounded-lg p-3 h-64">
              <div className="space-y-2">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-3 p-2 rounded hover:bg-secondary cursor-pointer"
                    onClick={() => toggleUser(user.id)}
                  >
                    <Checkbox checked={selectedUsers.has(user.id)} onCheckedChange={() => toggleUser(user.id)} />
                    <img
                      src={user.avatar_url || "/placeholder.svg"}
                      alt={user.username}
                      className="w-8 h-8 rounded-full"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{user.username}</p>
                      <p className="text-xs text-muted">{user.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted">
              <p>{availableUsers.length === 0 ? "All users are already in this channel" : "No users found"}</p>
            </div>
          )}

          {/* Selected count */}
          {selectedUsers.size > 0 && <p className="text-sm text-muted">{selectedUsers.size} user(s) selected</p>}

          {/* Action buttons */}
          <div className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleInvite} disabled={selectedUsers.size === 0 || loading}>
              {loading ? "Inviting..." : `Invite (${selectedUsers.size})`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
