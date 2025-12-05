# Team Chat Application - Local Setup Guide

Complete step-by-step instructions to run the application locally.

## Prerequisites

Before starting, make sure you have installed:

1. **Node.js & npm** - Download from https://nodejs.org/
   - Recommended version: Node.js 18 or higher
   
2. **MySQL** - Download from https://dev.mysql.com/downloads/mysql/
   - On Mac: `brew install mysql`
   - On Linux: `sudo apt-get install mysql-server`
   - On Windows: Download MySQL installer
   - Make sure MySQL service is running!

## Quick Start (Automated)

### On Mac/Linux:
\`\`\`bash
chmod +x setup.sh
./setup.sh
\`\`\`

### On Windows:
\`\`\`bash
setup.bat
\`\`\`

The script will:
- Install all dependencies
- Create the MySQL database
- Setup configuration files

## Manual Setup (Step-by-Step)

### Step 1: Install Dependencies
\`\`\`bash
npm install
\`\`\`

### Step 2: Start MySQL Service

**Mac:**
\`\`\`bash
brew services start mysql
# Or manually:
mysql.server start
\`\`\`

**Linux:**
\`\`\`bash
sudo service mysql start
\`\`\`

**Windows:**
- Open Services app
- Find "MySQL80" (or your version)
- Right-click and select "Start"
- Or from Command Prompt (as Admin):
\`\`\`bash
net start MySQL80
\`\`\`

### Step 3: Create Database

\`\`\`bash
mysql -u root < scripts/01_init_database.sql
\`\`\`

If you have a MySQL password:
\`\`\`bash
mysql -u root -p < scripts/01_init_database.sql
# Then enter your password when prompted
\`\`\`

### Step 4: Configure Environment

Create a `.env.local` file in the project root:

\`\`\`env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=team_chat

# Server Configuration
PORT=5000
NODE_ENV=development
SESSION_SECRET=your-secret-key-change-in-production

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:5000
\`\`\`

**Note:** If your MySQL password is different, update `DB_PASSWORD` value.

### Step 5: Start the Application

**Option A: Run both frontend and backend together**
\`\`\`bash
npm run dev
\`\`\`

**Option B: Run in separate terminals**

Terminal 1 (Backend):
\`\`\`bash
npm run dev-backend
\`\`\`

Terminal 2 (Frontend):
\`\`\`bash
npm run dev-frontend
\`\`\`

### Step 6: Open in Browser

Visit: http://localhost:3000

## Demo Credentials

Three demo accounts are pre-loaded in the database:

| Email | Password |
|-------|----------|
| alice@example.com | password123 |
| bob@example.com | password123 |
| charlie@example.com | password123 |

## Troubleshooting

### MySQL Connection Error
- Make sure MySQL service is running
- Check if `DB_HOST`, `DB_USER`, `DB_PASSWORD` are correct in `.env.local`
- Try connecting manually: `mysql -u root -p`

### Port Already in Use
If port 3000 or 5000 is already in use:

Update `.env.local`:
\`\`\`env
PORT=5001  # Change this
NEXT_PUBLIC_API_URL=http://localhost:5001
\`\`\`

Then restart: `npm run dev`

### Dependencies Installation Error
Try clearing cache and reinstalling:
\`\`\`bash
rm -rf node_modules package-lock.json
npm install
\`\`\`

### Database Already Exists Error
Drop the existing database first:
\`\`\`bash
mysql -u root -e "DROP DATABASE IF EXISTS team_chat;"
mysql -u root < scripts/01_init_database.sql
\`\`\`

### WebSocket Connection Error
- Make sure backend is running on port 5000
- Check browser console for errors (F12)
- Verify `NEXT_PUBLIC_API_URL` is correct in `.env.local`

## Project Structure

\`\`\`
.
├── app/                          # Next.js app directory
│   ├── layout.tsx               # Root layout
│   ├── page.tsx                 # Main page (login or chat)
│   └── globals.css              # Global styles
├── components/                   # React components
│   ├── ChatApp.tsx              # Main chat interface
│   ├── ChannelList.tsx          # Channel sidebar
│   ├── ChatWindow.tsx           # Message area
│   ├── MessageList.tsx          # Messages display
│   ├── MessageInput.tsx         # Message input form
│   ├── UserPresence.tsx         # Online users display
│   ├── ChannelHeader.tsx        # Channel info header
│   └── LoginForm.tsx            # Login/signup form
├── scripts/
│   └── 01_init_database.sql     # Database schema
├── server.js                     # Express backend server
├── package.json                  # Dependencies
├── .env.local                    # Environment variables
└── RUN.md                        # This file

\`\`\`

## Available Commands

\`\`\`bash
# Development (both backend and frontend)
npm run dev

# Backend only
npm run dev-backend

# Frontend only
npm run dev-frontend

# Production build
npm run build

# Start production server
npm run start

# Linting
npm run lint
\`\`\`

## Features Included

- User authentication (login/signup)
- Real-time messaging with WebSockets
- Multiple channels
- Online/offline status tracking
- Typing indicators
- Message editing and deletion
- Message search
- Private channels
- User presence
- Beautiful responsive UI

## What's Running Where

| Service | URL | Process |
|---------|-----|---------|
| Frontend (Next.js) | http://localhost:3000 | npm run dev-frontend |
| Backend (Express) | http://localhost:5000 | npm run dev-backend |
| MySQL Database | localhost:3306 | MySQL service |

## Need Help?

1. Check the troubleshooting section above
2. Review console logs (F12 in browser for frontend errors)
3. Check backend logs in terminal running `npm run dev-backend`
4. Ensure all services (MySQL, Node.js) are properly installed

---

**Happy Chatting!** 🚀
