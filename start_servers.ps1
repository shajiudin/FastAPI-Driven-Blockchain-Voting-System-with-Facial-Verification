# VoteChain Server Startup Script

Write-Host "🚀 Starting VoteChain servers..." -ForegroundColor Green

# Kill any existing processes
Write-Host "🔄 Stopping existing processes..." -ForegroundColor Yellow
Get-Process python, node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

# Start Backend API
Write-Host "🐍 Starting Backend API server..." -ForegroundColor Cyan
Start-Process cmd -ArgumentList "/k", "start_backend.bat"

# Wait a moment
Start-Sleep -Seconds 3

# Start Frontend
Write-Host "⚛️ Starting Frontend server..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"

# Wait for servers to start
Write-Host "⏳ Waiting for servers to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Test servers
Write-Host "🧪 Testing servers..." -ForegroundColor Yellow

try {
    $backendResponse = Invoke-WebRequest -Uri "http://127.0.0.1:8005" -TimeoutSec 5
    Write-Host "✅ Backend API: Running at http://localhost:8005" -ForegroundColor Green
    Write-Host "   Response: $($backendResponse.Content)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Backend API: Not responding" -ForegroundColor Red
}

try {
    $frontendResponse = Invoke-WebRequest -Uri "http://127.0.0.1:5173" -TimeoutSec 5
    Write-Host "✅ Frontend: Running at http://localhost:5173" -ForegroundColor Green
} catch {
    Write-Host "❌ Frontend: Not responding yet (may need more time)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🎉 VoteChain is starting up!" -ForegroundColor Green
Write-Host ""
Write-Host "📱 Access URLs:" -ForegroundColor White
Write-Host "   Backend API: http://localhost:8005" -ForegroundColor Cyan
Write-Host "   Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "   API Docs: http://localhost:8005/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "🔑 Admin Login:" -ForegroundColor White
Write-Host "   Email: admin@votechain.com" -ForegroundColor Yellow
Write-Host "   Password: admin123" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press any key to continue..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")



