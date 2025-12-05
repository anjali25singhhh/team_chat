import { create } from "zustand"

export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  isOnline: boolean
}

export interface Message {
  id: string
  channelId: string
  senderId: string
  sender: User
  text: string
  timestamp: string
  createdAt: Date
}

export interface Channel {
  id: string
  name: string
  description?: string
  createdBy: string
  members: User[]
  createdAt: Date
  updatedAt: Date
}

interface ChatStore {
  channels: Channel[]
  messages: Message[]
  currentChannelId: string | null
  onlineUsers: User[]
  isLoadingMessages: boolean
  isLoadingChannels: boolean

  setChannels: (channels: Channel[]) => void
  setMessages: (messages: Message[]) => void
  addMessage: (message: Message) => void
  setCurrentChannel: (channelId: string) => void
  setOnlineUsers: (users: User[]) => void
  addOnlineUser: (user: User) => void
  removeOnlineUser: (userId: string) => void
  setIsLoadingMessages: (loading: boolean) => void
  setIsLoadingChannels: (loading: boolean) => void
}

export const useChatStore = create<ChatStore>((set) => ({
  channels: [],
  messages: [],
  currentChannelId: null,
  onlineUsers: [],
  isLoadingMessages: false,
  isLoadingChannels: false,

  setChannels: (channels) => set({ channels }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),
  setCurrentChannel: (channelId) => set({ currentChannelId: channelId }),
  setOnlineUsers: (users) => set({ onlineUsers: users }),
  addOnlineUser: (user) =>
    set((state) => {
      const exists = state.onlineUsers.some((u) => u.id === user.id)
      if (exists) return { onlineUsers: state.onlineUsers }
      return { onlineUsers: [...state.onlineUsers, user] }
    }),
  removeOnlineUser: (userId) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((u) => u.id !== userId),
    })),
  setIsLoadingMessages: (loading) => set({ isLoadingMessages: loading }),
  setIsLoadingChannels: (loading) => set({ isLoadingChannels: loading }),
}))
