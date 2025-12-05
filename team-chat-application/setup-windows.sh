#!/bin/bash

echo "======================================"
echo "Team Chat Application Setup"
echo "======================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed. Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✓ Node.js found: $(node --version)"
echo ""

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "ERROR: MySQL is not installed. Please install MySQL from https://dev.mysql.com/downloads/mysql/"
    exit 1
fi

echo "✓ MySQL found"
echo ""

# Install dependencies
echo "Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "ERROR: npm install failed"
    exit 1
fi

echo "✓ Dependencies installed"
echo ""

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
    echo "Creating .env.local file..."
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
    echo "✓ .env.local created (update DB credentials if needed)"
else
    echo "✓ .env.local already exists"
fi

echo ""
echo "======================================"
echo "Setup Complete!"
echo "======================================"
echo ""
echo "NEXT STEPS:"
echo ""
echo "1. Make sure MySQL is running on localhost"
echo "2. Create the database by running:"
echo "   mysql -u root < scripts/01_init_database.sql"
echo ""
echo "3. Update .env.local with your MySQL credentials if needed"
echo ""
echo "4. Start the application with:"
echo "   npm run dev"
echo ""
echo "5. Open http://localhost:3000 in your browser"
echo ""
echo "LOGIN CREDENTIALS:"
echo "   Email: alice@example.com"
echo "   Password: password123"
echo ""
