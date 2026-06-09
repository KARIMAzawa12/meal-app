@echo off
cd /d "%~dp0"

if not exist node_modules (
  echo Installing dependencies...
  npm install --legacy-peer-deps
  if errorlevel 1 (
    echo.
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)

echo Starting Expo. Scan the QR code with Expo Go.
npx expo start --clear
pause
