@echo off
REM Complete setup script for Team Chat Application (Windows)

echo.
echo ================================================
echo Team Chat Application - Setup Script (Windows)
echo ================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed
    echo Please download from: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo Node.js version: %NODE_VERSION%

for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo npm version: %NPM_VERSION%
echo.

REM Check if MySQL is installed
where mysql >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: MySQL is not installed
    echo Please download from: https://dev.mysql.com/downloads/mysql/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('mysql --version') do echo MySQL version: %%i
echo.

REM Install dependencies
echo Installing dependencies...
call npm install
echo Dependencies installed successfully!
echo.

REM Create .env.local if it doesn't exist
if not exist ".env.local" (
    echo Creating .env.local file...
    (
        echo # Database Configuration
        echo DB_HOST=localhost
        echo DB_USER=root
        echo DB_PASSWORD=
        echo DB_NAME=team_chat
        echo.
        echo # Server Configuration
        echo PORT=5000
        echo NODE_ENV=development
        echo SESSION_SECRET=your-secret-key-change-in-production
        echo.
        echo # Frontend
        echo NEXT_PUBLIC_API_URL=http://localhost:5000
    ) > .env.local
    echo .env.local created successfully!
) else (
    echo .env.local already exists
)
echo.

REM Set up MySQL database
echo Setting up MySQL database...
echo Note: You may need to start MySQL service first
echo Windows: Services app ^> MySQL80 ^> Start
echo Or from terminal: net start MySQL80
echo.

setlocal enabledelayedexpansion
set /p mysql_password="Enter your MySQL root password (press Enter if none): "

if "!mysql_password!"=="" (
    mysql -u root < scripts\01_init_database.sql
) else (
    mysql -u root -p!mysql_password! < scripts\01_init_database.sql
)

if %errorlevel% equ 0 (
    echo Database setup completed successfully!
) else (
    echo ERROR: Failed to set up database
    echo Please ensure MySQL is running and your password is correct
    pause
    exit /b 1
)
echo.

echo ================================================
echo Setup Complete!
echo ================================================
echo.
echo Next steps:
echo 1. Start the backend: npm run dev-backend
echo 2. In another terminal, start the frontend: npm run dev-frontend
echo 3. Or run both together: npm run dev
echo 4. Open http://localhost:3000 in your browser
echo 5. Login with: alice@example.com / password123
echo.
pause
