param(
    [ValidateRange(1024, 65535)][int]$Port = 8766,
    [string]$Python = ''
)

$ErrorActionPreference = 'Stop'

if (!$Python) {
    $bundledPython = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
    $Python = if (Test-Path -LiteralPath $bundledPython) { $bundledPython } else { 'python' }
}
$pythonExecutable = (Get-Command $Python -CommandType Application).Source

$mistralKey = Read-Host 'API key Mistral moi' -AsSecureString
if ($mistralKey.Length -eq 0) {
    throw 'API key is empty.'
}
$env:ATLAS_LLM_BACKEND = 'api'
$env:ATLAS_API_BASE_URL = 'https://api.mistral.ai/v1'
$env:ATLAS_API_MODEL = 'ministral-8b-2512'
$env:ATLAS_API_KEY = [pscredential]::new('atlas', $mistralKey).GetNetworkCredential().Password
$mistralKey.Dispose()

try {
    & $pythonExecutable (Join-Path $PSScriptRoot 'server.py') --port $Port
} finally {
    Remove-Item Env:ATLAS_API_KEY -ErrorAction SilentlyContinue
}
