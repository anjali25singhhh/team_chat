# TeamChat - Slack-like Team Chat Application

A full-stack real-time team chat application built with Next.js, Express.js, WebSockets, and MySQL.

## Features

### Core Features
- ✅ **User Authentication** - Secure signup and login with bcryptjs
- ✅ **Real-time Messaging** - WebSocket-based instant messaging
- ✅ **Channels** - Create, join, and leave channels
- ✅ **Channel Types** - Support for public and private channels
- ✅ **Online Presence** - See who's online in real-time
- ✅ **Message History** - Paginated message loading
- ✅ **Member List** - View members in each channel

### Bonus Features
- ✅ **Message Editing** - Edit your own messages
- ✅ **Message Deletion** - Delete your own messages
- ✅ **Typing Indicators** - See when users are typing
- ✅ **Message Search** - Search messages in channels
- ✅ **Private Channels** - Create private channels
- ✅ **User Avatars** - Auto-generated avatars for users

## Tech Stack

### Frontend
- **Framework:** Next.js 16 (React 19)
- **Styling:** Tailwind CSS v4
- **Real-time:** WebSocket API
- **Language:** TypeScript

### Backend
- **Framework:** Express.js
- **Database:** MySQL with mysql2
- **Real-time:** WebSocket (websocket package)
- **Authentication:** bcryptjs
- **Security:** express-session, CORS

### Database
- **MySQL** with proper indexing and foreign keys
- Relational schema with users, channels, messages, presence tracking

## Setup Instructions

### Prerequisites
- Node.js 18+ installed
- MySQL server running
- npm or yarn package manager

### Backend Setup

1. **Install dependencies:**
\`\`\`bash
npm install
\`\`\`

2. **Create MySQL database:**
\`\`\`bash
mysql -u root -p
CREATE DATABASE team_chat;
EXIT;
\`\`\`

3. **Run database migration:**
\`\`\`bash
mysql -u root -p team_chat < scripts/01_init_database.sql
\`\`\`

4. **Configure environment variables:**
Edit `.env.local` and set your MySQL credentials:
\`\`\`
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=team_chat
SESSION_SECRET=your-secret-key
\`\`\`

5. **Start the backend server:**
\`\`\`bash
npm run dev
\`\`\`
Server runs on `http://localhost:5000`

### Frontend Setup

1. The frontend uses the same project structure.
2. In a new terminal, start the Next.js development server:
\`\`\`bash
npm run dev
\`\`\`
Frontend runs on `http://localhost:3000`

### Demo Credentials

Use these accounts to test:
- **Email:** alice@example.com
- **Email:** bob@example.com
- **Email:** charlie@example.com
- **Password:** password123 (for all accounts)

## Project Structure

\`\`\`
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main entry point
│   └── globals.css         # Global styles
├── components/
│   ├── LoginForm.tsx       # Authentication
│   ├── ChatApp.tsx         # Main app component
│   ├── ChannelList.tsx     # Channel management
│   ├── ChatWindow.tsx      # Chat interface
│   ├── MessageList.tsx     # Message display
│   ├── MessageInput.tsx    # Message input
│   ├── ChannelHeader.tsx   # Channel info
│   └── UserPresence.tsx    # Online users
├── scripts/
│   └── 01_init_database.sql  # Database schema
├── server.js               # Express server with WebSocket
├── package.json            # Dependencies
└── .env.local              # Environment variables
\`\`\`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Channels
- `GET /api/channels` - List all channels
- `POST /api/channels` - Create new channel
- `POST /api/channels/:channelId/join` - Join channel
- `POST /api/channels/:channelId/leave` - Leave channel
- `GET /api/channels/:channelId/members` - Get channel members

### Messages
- `GET /api/messages/:channelId` - Get messages with pagination
- `GET /api/messages/:channelId/search` - Search messages
- `PUT /api/messages/:messageId` - Edit message
- `DELETE /api/messages/:messageId` - Delete message

### Presence
- `GET /api/presence/online` - Get online users

## WebSocket Events

### Client to Server
- `JOIN_CHANNEL` - Join a channel
- `LEAVE_CHANNEL` - Leave a channel
- `SEND_MESSAGE` - Send a message
- `TYPING` - User is typing
- `STOP_TYPING` - User stopped typing
- `USER_ONLINE` - User came online
- `USER_OFFLINE` - User went offline
- `EDIT_MESSAGE` - Edit a message
- `DELETE_MESSAGE` - Delete a message

### Server to Client
- `NEW_MESSAGE` - New message received
- `MESSAGE_EDITED` - Message was edited
- `MESSAGE_DELETED` - Message was deleted
- `TYPING` - User is typing
- `STOP_TYPING` - User stopped typing
- `USER_ONLINE` - User came online
- `USER_OFFLINE` - User went offline
- `USER_JOINED` - User joined channel
- `USER_LEFT` - User left channel

## Key Design Decisions

1. **WebSockets for Real-time** - Chose WebSockets over SSE for full-duplex communication
2. **Session-based Auth** - Used express-session for simple, secure session management
3. **MySQL Relational Schema** - Proper normalization with foreign keys and indexes
4. **Tailwind CSS Styling** - Utility-first CSS for rapid UI development
5. **Component Architecture** - Reusable React components for maintainability
6. **Error Handling** - Try-catch blocks and validation on both frontend and backend
7. **Presence Tracking** - Database-backed presence for accuracy across tabs

## Deployment

### Frontend (Vercel)
1. Push code to GitHub
2. Connect GitHub repo to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy automatically on push

### Backend (Heroku/Railway/Fly.io)
1. Set environment variables on hosting platform
2. Deploy with Git or CLI
3. Scale as needed

## Limitations & Assumptions

- Message editing shows edit timestamp but preserves original
- Typing indicators clear after 3 seconds of inactivity
- Presence is stored in database and real-time via WebSocket
- Private channels are permission-based, not enforced at DB level
- No rate limiting on API endpoints (add in production)
- No file/image uploads (future feature)
- Messages aren't encrypted (add SSL/TLS for production)

## Future Enhancements

- File upload support
- Message reactions/emojis
- User profiles and bio
- Direct messaging
- Voice/video calls
- Message threading
- Advanced search filters
- User permissions and roles
- Channel categories
- Message pinning

## License

MIT

## Support

For issues or questions, please reach out via email: ajay@deeref.co
