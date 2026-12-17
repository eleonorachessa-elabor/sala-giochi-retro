# Piccolo server locale per provare la Sala Giochi nel browser di Claude.
# (Per giocare basta il doppio clic su index.html: questo serve solo ai test.)
# Uso:  powershell -ExecutionPolicy Bypass -File strumenti\server.ps1 [-Porta 8765]
param([int]$Porta = 8765)

$radice = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$tipi = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.json' = 'application/json'
  '.svg' = 'image/svg+xml'; '.wav' = 'audio/wav'; '.mp3' = 'audio/mpeg'
}
$ascolto = New-Object System.Net.HttpListener
$ascolto.Prefixes.Add("http://localhost:$Porta/")
$ascolto.Start()
Write-Host "Sala Giochi su http://localhost:$Porta/  (cartella: $radice)"
while ($ascolto.IsListening) {
  $c = $ascolto.GetContext()
  try {
    $rel = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $radice $rel))
    if ($file.StartsWith($radice) -and (Test-Path $file -PathType Leaf)) {
      $byte = [IO.File]::ReadAllBytes($file)
      $est = [IO.Path]::GetExtension($file).ToLower()
      $c.Response.ContentType = $(if ($tipi[$est]) { $tipi[$est] } else { 'application/octet-stream' })
      $c.Response.Headers.Add('Cache-Control', 'no-store')
      $c.Response.OutputStream.Write($byte, 0, $byte.Length)
    } else {
      $c.Response.StatusCode = 404
    }
  } catch { $c.Response.StatusCode = 500 }
  $c.Response.Close()
}
