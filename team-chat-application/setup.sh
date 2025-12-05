#!/bin/bash
# Complete setup script for Team Chat Application
# This script sets up everything needed to run the app locally

echo "================================================"
echo "Team Chat Application - Setup Script"
echo "================================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed"
    echo "Please download and install from: https://nodejs.org/"
    exit 1
fi

echo "Node.js version: $(node -v)"
echo "npm version: $(npm -v)"
echo ""

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "ERROR: MySQL is not installed"
    echo "Please download and install from: https://dev.mysql.com/downloads/mysql/"
    echo "On Mac: brew install mysql"
    echo "On Linux: sudo apt-get install mysql-server"
    echo "On Windows: Download MySQL installer"
    exit 1
fi

echo "MySQL version: $(mysql --version)"
echo ""

# Install dependencies
echo "Installing dependencies..."
npm install
echo "Dependencies installed successfully!"
echo ""

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
    echo "Creating .env.local file..."
    cp .env.local .env.local.backup 2>/dev/null || true
    cat > .env.local << 'EOF'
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
EOF
    echo ".env.local created successfully!"
else
    echo ".env.local already exists"
fi
echo ""

# Create MySQL database
echo "Setting up MySQL database..."
echo "Please enter your MySQL root password (press Enter if there's no password):"
read -s mysql_password

if [ -z "$mysql_password" ]; then
    mysql -u root < scripts/01_init_database.sql
else
    mysql -u root -p"$mysql_password" < scripts/01_init_database.sql
fi

if [ $? -eq 0 ]; then
    echo "Database setup completed successfully!"
else
    echo "ERROR: Failed to set up database"
    echo "Please ensure MySQL is running and your password is correct"
    exit 1
fi
echo ""

echo "================================================"
echo "Setup Complete!"
echo "================================================"
echo ""
echo "Next steps:"
echo "1. Start the server: npm run dev-backend"
echo "2. In another terminal, start the frontend: npm run dev-frontend"
echo "3. Or run both together: npm run dev"
echo "4. Open http://localhost:3000 in your browser"
echo "5. Login with: alice@example.com / password123"
echo ""
