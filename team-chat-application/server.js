// Main Express server with WebSocket support
// This file sets up the backend API and real-time communication

import express from "express"
import session from "express-session"
import { createPool } from "mysql2/promise"
import WebSocketServer from "websocket"
import cors from "cors"
import bcryptjs from "bcryptjs"
import dotenv from "dotenv"
import http from "http"

dotenv.config({ path: ".env.local" })

const app = express()
const PORT = process.env.PORT || 5000
const httpServer = http.createServer(app)
const wsServer = new WebSocketServer.server({
  httpServer,
  maxReceivedFrameSize: 64 * 1024 * 1024,
})

// Global variables for tracking connections
let pool = null
let db = null
const wsConnections = new Map() // channelId -> [connections]
const userConnections = new Map() // userId -> Set of connection IDs

// Middleware
app.use(express.json())
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"],
  }),
)
app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-secret-key",
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24, // 24 hours
      sameSite: "lax", // Added sameSite for CORS with credentials
    },
  }),
)

async function executeWithRetry(query, params, maxRetries = 3) {
  let lastError
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await db.execute(query, params)
    } catch (error) {
      lastError = error
      // Retry on connection errors
      if (
        error.code === "PROTOCOL_CONNECTION_LOST" ||
        error.code === "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR" ||
        error.code === "ECONNRESET" ||
        error.message.includes("read ECONNRESET")
      ) {
        console.log(`[v0] Query retry ${i + 1}/${maxRetries} due to connection error`)
        if (i < maxRetries - 1) {
          await new Promise((resolve) => setTimeout(resolve, 100 * (i + 1)))
        }
      } else {
        throw error
      }
    }
  }
  throw lastError
}

// Initialize database connection with better error handling
async function initDb() {
  try {
    pool = await createPool({
      host: process.env.DATABASE_HOST || "localhost",
      port: process.env.DATABASE_PORT ? parseInt(process.env.DATABASE_PORT) : 3306,
      user: process.env.DATABASE_USER || "root",
      password: process.env.DATABASE_PASSWORD || "",
      database: process.env.DATABASE_NAME || "railway",
      waitForConnections: true,
      connectionLimit: 20,
      queueLimit: 0,
      ssl: {
        rejectUnauthorized: false, // Required for Railway public TCP
      },
    });

    pool.on("error", (err) => {
      console.error("Pool error:", err)
    })

    const connection = await pool.getConnection()
    await connection.ping()
    connection.release()

    console.log("✓ Database connected successfully")
    db = pool
    return true
  } catch (err) {
    console.error("✗ Database connection error:", err.message)
    console.log("Retrying in 5 seconds...")
    return false
  }
}

async function startServer() {
  let connected = false
  let attempts = 0
  const maxAttempts = 10

  while (!connected && attempts < maxAttempts) {
    connected = await initDb()
    if (!connected) {
      attempts++
      await new Promise((resolve) => setTimeout(resolve, 5000))
    }
  }

  if (!connected) {
    console.error("✗ Failed to connect to database after multiple attempts. Exiting.")
    process.exit(1)
  }

  httpServer.on("error", (err) => {
    console.error("Server error:", err)
  })

  // Handle low-level HTTP client errors (e.g., sockets closing abruptly)
  httpServer.on("clientError", (err, socket) => {
    if (err.code === "ECONNRESET" || (err.message || "").includes("ECONNRESET")) {
      // Common when clients disconnect or refresh; safe to ignore
      socket.destroy()
      return
    }
    console.error("HTTP client error:", err)
    socket.destroy()
  })

  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

// ============ AUTH ROUTES ============

// Signup endpoint
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body

    if (!username || !email || !password) {
      return res.status(400).json({ error: "Missing required fields" })
    }

    const hashedPassword = await bcryptjs.hash(password, 10)

    const [result] = await db.execute("INSERT INTO users (username, email, password, avatar_url) VALUES (?, ?, ?, ?)", [
      username,
      email,
      hashedPassword,
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
    ])

    const [user] = await db.execute("SELECT * FROM users WHERE id = ?", [result.insertId])

    // Ensure presence row exists for this user
    await db.execute(
      "INSERT INTO user_presence (user_id, is_online) VALUES (?, FALSE) ON DUPLICATE KEY UPDATE user_id = user_id",
      [result.insertId],
    )

    req.session.userId = result.insertId

    res.json({
      message: "Signup successful",
      user: {
        id: user[0].id,
        username: user[0].username,
        email: user[0].email,
        avatar_url: user[0].avatar_url,
      },
    })
  } catch (err) {
    console.error("Signup error:", err)
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Username or email already exists" })
    }
    res.status(500).json({ error: "Signup failed" })
  }
})

// Login endpoint
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" })
    }

    const [users] = await db.execute("SELECT * FROM users WHERE email = ?", [email])

    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    const user = users[0]
    const isValidPassword = await bcryptjs.compare(password, user.password)

    if (!isValidPassword) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    req.session.userId = user.id

    // Ensure presence row exists and mark user as online on login
    await db.execute(
      "INSERT INTO user_presence (user_id, is_online) VALUES (?, TRUE) ON DUPLICATE KEY UPDATE is_online = TRUE",
      [user.id],
    )

    res.json({
      message: "Login successful",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar_url: user.avatar_url,
      },
    })
  } catch (err) {
    console.error("Login error:", err)
    res.status(500).json({ error: "Login failed" })
  }
})

// Logout endpoint
app.post("/api/auth/logout", async (req, res) => {
  try {
    const userId = req.session.userId

    if (userId) {
      // Mark user as offline on logout
      await db.execute("UPDATE user_presence SET is_online = FALSE WHERE user_id = ?", [userId])
    }

    req.session.destroy(() => {
      res.json({ message: "Logout successful" })
    })
  } catch (err) {
    console.error("Logout error:", err)
    res.status(500).json({ error: "Logout failed" })
  }
})

// Get current user
app.get("/api/auth/me", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const [users] = await db.execute("SELECT id, username, email, avatar_url FROM users WHERE id = ?", [
      req.session.userId,
    ])

    if (users.length === 0) {
      return res.status(401).json({ error: "User not found" })
    }

    res.json({
      user: users[0],
    })
  } catch (err) {
    console.error("Auth check error:", err)
    res.status(500).json({ error: "Failed to fetch user" })
  }
})

// ============ CHANNEL ROUTES ============

// Get all channels
app.get("/api/channels", async (req, res) => {
  try {
    const [channels] = await executeWithRetry("SELECT * FROM channels ORDER BY created_at DESC", [])
    res.json(channels)
  } catch (err) {
    console.error("Get channels error:", err)
    res.status(500).json({ error: "Failed to fetch channels" })
  }
})

// Create channel
app.post("/api/channels", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const { name, description, is_private } = req.body

    if (!name) {
      return res.status(400).json({ error: "Channel name required" })
    }

    const [result] = await db.execute(
      "INSERT INTO channels (name, description, is_private, created_by) VALUES (?, ?, ?, ?)",
      [name, description || "", is_private || false, req.session.userId],
    )

    // Add creator to channel
    await db.execute("INSERT IGNORE INTO channel_members (channel_id, user_id) VALUES (?, ?)", [
      result.insertId,
      req.session.userId,
    ])

    res.json({ id: result.insertId, name, description, is_private })
  } catch (err) {
    console.error("Create channel error:", err)
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Channel name already exists" })
    }
    res.status(500).json({ error: "Failed to create channel" })
  }
})

// Join channel
app.post("/api/channels/:channelId/join", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const { channelId } = req.params

    await db.execute("INSERT IGNORE INTO channel_members (channel_id, user_id) VALUES (?, ?)", [
      channelId,
      req.session.userId,
    ])

    res.json({ message: "Joined channel" })
  } catch (err) {
    console.error("Join channel error:", err)
    res.status(500).json({ error: "Failed to join channel" })
  }
})

// Leave channel
app.post("/api/channels/:channelId/leave", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const { channelId } = req.params

    await db.execute("DELETE FROM channel_members WHERE channel_id = ? AND user_id = ?", [
      channelId,
      req.session.userId,
    ])

    res.json({ message: "Left channel" })
  } catch (err) {
    console.error("Leave channel error:", err)
    res.status(500).json({ error: "Failed to leave channel" })
  }
})

// Get channel members
app.get("/api/channels/:channelId/members", async (req, res) => {
  try {
    const { channelId } = req.params

    const [members] = await db.execute(
      `SELECT u.* FROM users u 
       INNER JOIN channel_members cm ON u.id = cm.user_id 
       WHERE cm.channel_id = ?`,
      [channelId],
    )

    res.json(members)
  } catch (err) {
    console.error("Get members error:", err)
    res.status(500).json({ error: "Failed to fetch members" })
  }
})

// Add user to channel (invite)
app.post("/api/channels/:channelId/add-member", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const { channelId } = req.params
    const { userId } = req.body

    if (!userId) {
      return res.status(400).json({ error: "User ID required" })
    }

    // Check if channel creator/admin (optional - can be removed for open invites)
    const [channel] = await db.execute("SELECT created_by FROM channels WHERE id = ?", [channelId])

    if (channel.length === 0) {
      return res.status(404).json({ error: "Channel not found" })
    }

    // Add user to channel
    await db.execute("INSERT IGNORE INTO channel_members (channel_id, user_id) VALUES (?, ?)", [channelId, userId])

    res.json({ message: "User added to channel" })
  } catch (err) {
    console.error("Add member error:", err)
    res.status(500).json({ error: "Failed to add user to channel" })
  }
})

// ============ MESSAGE ROUTES ============

// Get messages with pagination
app.get("/api/channels/:channelId/messages", async (req, res) => {
  try {
    const channelId = Number.parseInt(req.params.channelId, 10)
    const page = Number.parseInt(req.query.page || "0", 10)
    const limit = Number.parseInt(req.query.limit || "50", 10)

    // Validate parameters
    if (isNaN(channelId) || isNaN(page) || isNaN(limit)) {
      return res.status(400).json({
        error: "Invalid pagination parameters",
        messages: [],
        total: 0,
        page: 0,
        hasMore: false,
      })
    }

    const offset = page * limit

    const [messages] = await executeWithRetry(
      `SELECT m.*, u.username, u.avatar_url 
       FROM messages m 
       INNER JOIN users u ON m.user_id = u.id 
       WHERE m.channel_id = ? AND m.is_deleted = FALSE 
       ORDER BY m.created_at DESC 
       LIMIT ${Math.max(0, limit)} OFFSET ${Math.max(0, offset)}`,
      [channelId],
    )

    // Reverse to get chronological order
    messages.reverse()

    const [count] = await executeWithRetry(
      "SELECT COUNT(*) as total FROM messages WHERE channel_id = ? AND is_deleted = FALSE",
      [channelId],
    )

    res.json({
      messages,
      total: count[0]?.total || 0,
      page,
      hasMore: (page + 1) * limit < (count[0]?.total || 0),
    })
  } catch (error) {
    console.error("Get messages error:", error)
    res.status(500).json({
      error: "Failed to fetch messages",
      messages: [],
      total: 0,
      page: 0,
      hasMore: false,
    })
  }
})

// Search messages
app.get("/api/channels/:channelId/messages/search", async (req, res) => {
  try {
    const { channelId } = req.params
    const { query } = req.query

    if (!query) {
      return res.status(400).json({ error: "Search query required" })
    }

    const searchTerm = `%${query}%`
    const [messages] = await db.execute(
      `SELECT m.*, u.username, u.avatar_url 
       FROM messages m 
       INNER JOIN users u ON m.user_id = u.id 
       WHERE m.channel_id = ? AND m.is_deleted = FALSE AND m.content LIKE ? 
       ORDER BY m.created_at DESC`,
      [channelId, searchTerm],
    )

    res.json(messages)
  } catch (err) {
    console.error("Search messages error:", err)
    res.status(500).json({ error: "Failed to search messages" })
  }
})

// Delete message
app.delete("/api/messages/:messageId", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const { messageId } = req.params

    const [message] = await db.execute("SELECT * FROM messages WHERE id = ?", [messageId])

    if (message.length === 0) {
      return res.status(404).json({ error: "Message not found" })
    }

    if (message[0].user_id !== req.session.userId) {
      return res.status(403).json({ error: "Not authorized" })
    }

    await db.execute("UPDATE messages SET is_deleted = TRUE WHERE id = ?", [messageId])

    res.json({ message: "Message deleted" })
  } catch (err) {
    console.error("Delete message error:", err)
    res.status(500).json({ error: "Failed to delete message" })
  }
})

// Edit message
app.put("/api/messages/:messageId", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" })
    }

    const { messageId } = req.params
    const { content } = req.body

    if (!content) {
      return res.status(400).json({ error: "Content required" })
    }

    const [message] = await db.execute("SELECT * FROM messages WHERE id = ?", [messageId])

    if (message.length === 0) {
      return res.status(404).json({ error: "Message not found" })
    }

    if (message[0].user_id !== req.session.userId) {
      return res.status(403).json({ error: "Not authorized" })
    }

    await db.execute("UPDATE messages SET content = ?, edited_at = NOW() WHERE id = ?", [content, messageId])

    res.json({ message: "Message edited" })
  } catch (err) {
    console.error("Edit message error:", err)
    res.status(500).json({ error: "Failed to edit message" })
  }
})

// ============ PRESENCE ROUTES ============

// Get online users
app.get("/api/presence/online", async (req, res) => {
  try {
    const [onlineUsers] = await db.execute(
      `SELECT u.* FROM users u 
       INNER JOIN user_presence up ON u.id = up.user_id 
       WHERE up.is_online = TRUE`,
    )

    res.json(onlineUsers)
  } catch (err) {
    console.error("Get online users error:", err)
    res.status(500).json({ error: "Failed to fetch online users" })
  }
})

// ============ USER ROUTES ============

// Get all users
app.get("/api/users", async (req, res) => {
  try {
    const [users] = await db.execute("SELECT id, username, email, avatar_url FROM users")
    res.json(users)
  } catch (err) {
    console.error("Get users error:", err)
    res.status(500).json({ error: "Failed to fetch users" })
  }
})

// ============ WEBSOCKET HANDLERS ============

// The "websocket" server emits "request" events; we must accept the request
// to establish a connection before we can receive messages.
wsServer.on("request", (request) => {
  const connection = request.accept(null, request.origin)
  console.log("New WebSocket connection")
  const connId = Math.random().toString(36).substr(2, 9)

  // Handle WebSocket-level errors so they don't bubble up as uncaught exceptions
  connection.on("error", (err) => {
    if (err.code === "ECONNRESET" || (err.message || "").includes("ECONNRESET")) {
      console.log("WebSocket connection reset by peer")
      return
    }
    console.error("WebSocket connection error:", err)
  })

  connection.on("message", async (message) => {
    try {
      const data = JSON.parse(message.utf8Data)

      // Handle different message types
      switch (data.type) {
        case "JOIN_CHANNEL":
          handleJoinChannel(connection, connId, data)
          break

        case "LEAVE_CHANNEL":
          handleLeaveChannel(connection, connId, data)
          break

        case "SEND_MESSAGE":
          await handleSendMessage(connection, connId, data)
          break

        case "TYPING":
          handleTyping(connection, connId, data)
          break

        case "STOP_TYPING":
          handleStopTyping(connection, connId, data)
          break

        case "USER_ONLINE":
          await handleUserOnline(connection, connId, data)
          break

        case "USER_OFFLINE":
          await handleUserOffline(connection, connId, data)
          break

        case "DELETE_MESSAGE":
          await handleDeleteMessage(connection, connId, data)
          break

        case "EDIT_MESSAGE":
          await handleEditMessage(connection, connId, data)
          break
      }
    } catch (err) {
      console.error("WebSocket message error:", err)
    }
  })

  connection.on("close", () => {
    console.log("WebSocket connection closed")
    // Clean up connections
    for (const [channelId, conns] of wsConnections.entries()) {
      wsConnections.set(
        channelId,
        conns.filter((c) => c.connId !== connId),
      )
    }
  })
})

// Helper: Join channel
function handleJoinChannel(connection, connId, data) {
  const { channelId, userId } = data
  const key = `channel_${channelId}`

  if (!wsConnections.has(channelId)) {
    wsConnections.set(channelId, [])
  }

  wsConnections.get(channelId).push({ connection, connId, userId })

  // Notify others
  broadcastToChannel(channelId, {
    type: "USER_JOINED",
    userId,
    channelId,
  })
}

// Helper: Leave channel
function handleLeaveChannel(connection, connId, data) {
  const { channelId, userId } = data

  if (wsConnections.has(channelId)) {
    wsConnections.set(
      channelId,
      wsConnections.get(channelId).filter((c) => c.connId !== connId),
    )
  }

  broadcastToChannel(channelId, {
    type: "USER_LEFT",
    userId,
    channelId,
  })
}

// Helper: Send message
async function handleSendMessage(connection, connId, data) {
  const { channelId, userId, content } = data

  try {
    const [result] = await db.execute("INSERT INTO messages (channel_id, user_id, content) VALUES (?, ?, ?)", [
      channelId,
      userId,
      content,
    ])

    const [message] = await db.execute(
      `SELECT m.*, u.username, u.avatar_url FROM messages m 
       INNER JOIN users u ON m.user_id = u.id WHERE m.id = ?`,
      [result.insertId],
    )

    broadcastToChannel(channelId, {
      type: "NEW_MESSAGE",
      message: message[0],
    })

    // Clear typing indicator
    await db.execute("DELETE FROM typing_indicators WHERE user_id = ? AND channel_id = ?", [userId, channelId])

    broadcastToChannel(channelId, {
      type: "STOP_TYPING",
      userId,
    })
  } catch (err) {
    console.error("Send message error:", err)
  }
}

// Helper: Typing indicator
function handleTyping(connection, connId, data) {
  const { channelId, userId, username } = data

  broadcastToChannel(channelId, {
    type: "TYPING",
    userId,
    username,
  })
}

// Helper: Stop typing
function handleStopTyping(connection, connId, data) {
  const { channelId, userId } = data

  broadcastToChannel(channelId, {
    type: "STOP_TYPING",
    userId,
  })
}

// Helper: User online
async function handleUserOnline(connection, connId, data) {
  const { userId } = data

  try {
    // Ensure presence row exists and mark online
    await db.execute(
      "INSERT INTO user_presence (user_id, is_online) VALUES (?, TRUE) ON DUPLICATE KEY UPDATE is_online = TRUE",
      [userId],
    )

    const [user] = await db.execute("SELECT * FROM users WHERE id = ?", [userId])

    // Broadcast to all channels
    for (const conns of wsConnections.values()) {
      for (const conn of conns) {
        if (conn.connection.connected) {
          conn.connection.sendUTF(
            JSON.stringify({
              type: "USER_ONLINE",
              user: user[0],
            }),
          )
        }
      }
    }
  } catch (err) {
    console.error("User online error:", err)
  }
}

// Helper: User offline
async function handleUserOffline(connection, connId, data) {
  const { userId } = data

  try {
    await db.execute("UPDATE user_presence SET is_online = FALSE WHERE user_id = ?", [userId])

    // Broadcast to all channels
    for (const conns of wsConnections.values()) {
      for (const conn of conns) {
        if (conn.connection.connected) {
          conn.connection.sendUTF(
            JSON.stringify({
              type: "USER_OFFLINE",
              userId,
            }),
          )
        }
      }
    }
  } catch (err) {
    console.error("User offline error:", err)
  }
}

// Helper: Delete message
async function handleDeleteMessage(connection, connId, data) {
  const { messageId, channelId } = data

  try {
    await db.execute("UPDATE messages SET is_deleted = TRUE WHERE id = ?", [messageId])

    broadcastToChannel(channelId, {
      type: "MESSAGE_DELETED",
      messageId,
    })
  } catch (err) {
    console.error("Delete message error:", err)
  }
}

// Helper: Edit message
async function handleEditMessage(connection, connId, data) {
  const { messageId, channelId, content } = data

  try {
    await db.execute("UPDATE messages SET content = ?, edited_at = NOW() WHERE id = ?", [content, messageId])

    const [message] = await db.execute(
      `SELECT m.*, u.username, u.avatar_url FROM messages m 
       INNER JOIN users u ON m.user_id = u.id WHERE m.id = ?`,
      [messageId],
    )

    broadcastToChannel(channelId, {
      type: "MESSAGE_EDITED",
      message: message[0],
    })
  } catch (err) {
    console.error("Edit message error:", err)
  }
}

// Helper: Broadcast to channel
function broadcastToChannel(channelId, data) {
  if (wsConnections.has(channelId)) {
    const conns = wsConnections.get(channelId)
    const message = JSON.stringify(data)

    for (const conn of conns) {
      if (conn.connection.connected) {
        conn.connection.sendUTF(message)
      }
    }
  }
}

// Start server
startServer().catch((err) => {
  console.error("Failed to start server:", err)
  process.exit(1)
})

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason)
})

process.on("uncaughtException", (error) => {
  // Quietly handle connection resets, which are common when clients disconnect
  if (error.code === "ECONNRESET" || (error.message || "").includes("ECONNRESET")) {
    console.log("Connection reset by peer (ignored)")
    return
  }

  console.error("Uncaught Exception:", error)
})
