# Prints your current ngrok HTTPS URL and full webhook path (when ngrok is running).
$base = "http://127.0.0.1:4040"
try {
  $j = Invoke-RestMethod -Uri "$base/api/tunnels" -ErrorAction Stop
  $https = ($j.tunnels | Where-Object { $_.proto -eq "https" } | Select-Object -First 1).public_url
  if (-not $https) {
    Write-Host "No HTTPS tunnel found. Start ngrok: ngrok http 5000" -ForegroundColor Yellow
    exit 1
  }
  Write-Host ""
  Write-Host "Public base URL:  $https"
  Write-Host "Webhook URL:      $https/webhook"
  Write-Host ""
  Write-Host "Paste Webhook URL in Meta (Page + Instagram). Verify token must match WEBHOOK_VERIFY_TOKEN in server/.env"
  Write-Host ""
} catch {
  Write-Host "ngrok API not reachable at $base. Is ngrok running? (ngrok http 5000)" -ForegroundColor Yellow
  exit 1
}
