# Run after you have an ngrok authtoken from https://dashboard.ngrok.com/get-started/your-authtoken
param(
  [Parameter(Mandatory = $true)]
  [string]$Authtoken
)

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

ngrok config add-authtoken $Authtoken
Write-Host ""
Write-Host "Authtoken saved. Start tunnel with:"
Write-Host '  ngrok http 5000'
Write-Host ""
Write-Host "Webhook callback URL (Meta Dashboard):"
Write-Host '  https://YOUR-NGROK-SUBDOMAIN.ngrok-free.app/webhook'
Write-Host ""
Write-Host "Verify token (use in Meta + server .env):"
Write-Host "  unified_inbox_verify_2026"
