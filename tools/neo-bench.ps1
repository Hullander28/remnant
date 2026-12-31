# Browser benchmark for a public Remnant commit. Works in Windows PowerShell 5.1.
# Example: powershell -File tools\neo-bench.ps1 0cf7e56
param(
  [Parameter(Position = 0)]
  [string]$Commit = "main"
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$started = Get-Date
$overallDeadline = $started.AddMinutes(7.5)
$tempRoot = [IO.Path]::GetTempPath()
$root = Join-Path $tempRoot ("remnant neo " + [guid]::NewGuid().ToString("n"))
$profile = Join-Path $root "profile dir"
$src = Join-Path $root "src"
$resultPath = Join-Path $root "bench-result.json"
$listener = $null
$browser = $null
$server = $null
$port = 0

function Stop-Tree([int]$ProcessId) {
  if ($ProcessId -le 0) { return }
  & taskkill.exe /PID $ProcessId /T /F 2>$null | Out-Null
}

function Find-Browser {
  $paths = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  )
  foreach ($p in $paths) { if ($p -and (Test-Path -LiteralPath $p)) { return $p } }
  throw "Edge or Chrome was not found."
}

function Get-Mime([string]$ext) {
  switch ($ext.ToLowerInvariant()) {
    ".html" { "text/html; charset=utf-8" }
    ".js" { "text/javascript; charset=utf-8" }
    ".css" { "text/css; charset=utf-8" }
    ".json" { "application/json" }
    ".png" { "image/png" }
    ".webp" { "image/webp" }
    ".mp3" { "audio/mpeg" }
    ".mp4" { "video/mp4" }
    ".svg" { "image/svg+xml" }
    ".webmanifest" { "application/manifest+json" }
    default { "application/octet-stream" }
  }
}

try {
  New-Item -ItemType Directory -Path $root, $profile, $src | Out-Null
  $zip = Join-Path $root "src.zip"
  $url = "https://github.com/Hullander28/remnant/archive/$Commit.zip"
  & curl.exe -L --fail --silent --show-error -o $zip $url
  if ($LASTEXITCODE -ne 0) { throw "Download failed for $Commit" }
  & tar.exe -xf $zip -C $src
  if ($LASTEXITCODE -ne 0) { throw "Extract failed" }
  $game = Get-ChildItem -LiteralPath $src | Where-Object { $_.PSIsContainer } | Select-Object -First 1
  if (-not $game) { throw "Downloaded archive had no source folder." }
  $gameRoot = $game.FullName

  $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  $listener.Start()
  $port = ([System.Net.IPEndPoint]$listener.LocalEndpoint).Port

  $serve = {
    param($listener, $gameRoot, $resultPath)
    function Mime([string]$ext) {
      switch ($ext.ToLowerInvariant()) {
        ".html" { "text/html; charset=utf-8" }
        ".js" { "text/javascript; charset=utf-8" }
        ".css" { "text/css; charset=utf-8" }
        ".json" { "application/json" }
        ".png" { "image/png" }
        ".webp" { "image/webp" }
        ".mp3" { "audio/mpeg" }
        ".mp4" { "video/mp4" }
        ".svg" { "image/svg+xml" }
        ".webmanifest" { "application/manifest+json" }
        default { "application/octet-stream" }
      }
    }
    function Send($stream, [int]$code, [string]$type, [byte[]]$bytes) {
      $reason = if ($code -eq 200) { "OK" } elseif ($code -eq 404) { "Not Found" } else { "Error" }
      $head = "HTTP/1.1 $code $reason`r`nContent-Type: $type`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n"
      $hb = [Text.Encoding]::ASCII.GetBytes($head)
      $stream.Write($hb, 0, $hb.Length)
      if ($bytes.Length -gt 0) { $stream.Write($bytes, 0, $bytes.Length) }
    }
    while ($true) {
      $client = $null
      try { $client = $listener.AcceptTcpClient() } catch { break }
      try {
        $stream = $client.GetStream()
        $stream.ReadTimeout = 15000
        $buffer = New-Object byte[] 65536
        $ms = New-Object IO.MemoryStream
        $headerEnd = -1
        while ($headerEnd -lt 0) {
          $n = $stream.Read($buffer, 0, $buffer.Length)
          if ($n -le 0) { break }
          $ms.Write($buffer, 0, $n)
          $text = [Text.Encoding]::ASCII.GetString($ms.ToArray())
          $headerEnd = $text.IndexOf("`r`n`r`n")
        }
        $raw = $ms.ToArray()
        $headerText = [Text.Encoding]::ASCII.GetString($raw)
        $split = $headerText.IndexOf("`r`n`r`n")
        if ($split -lt 0) { continue }
        $head = $headerText.Substring(0, $split)
        $lines = $head -split "`r`n"
        $parts = $lines[0] -split " "
        $method = $parts[0]
        $target = $parts[1]
        $length = 0
        foreach ($line in $lines) {
          if ($line -match "^Content-Length:\s*(\d+)") { $length = [int]$Matches[1] }
        }
        $bodyStart = $split + 4
        $body = New-Object IO.MemoryStream
        if ($raw.Length -gt $bodyStart) { $body.Write($raw, $bodyStart, $raw.Length - $bodyStart) }
        while ($body.Length -lt $length) {
          $n = $stream.Read($buffer, 0, [Math]::Min($buffer.Length, $length - $body.Length))
          if ($n -le 0) { break }
          $body.Write($buffer, 0, $n)
        }
        $pathOnly = ($target -split "\?")[0]
        if ($method -eq "POST" -and $pathOnly -eq "/bench-result") {
          $json = [Text.Encoding]::UTF8.GetString($body.ToArray())
          [IO.File]::WriteAllText($resultPath, $json)
          Send $stream 200 "text/plain" ([Text.Encoding]::UTF8.GetBytes("ok"))
        } else {
          $rel = [Uri]::UnescapeDataString($pathOnly.TrimStart("/"))
          if ([string]::IsNullOrWhiteSpace($rel)) { $rel = "index.html" }
          $file = [IO.Path]::GetFullPath((Join-Path $gameRoot $rel))
          $rootFull = [IO.Path]::GetFullPath($gameRoot)
          if (-not $file.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
            Send $stream 404 "text/plain" ([Text.Encoding]::UTF8.GetBytes("missing"))
          } else {
            $bytes = [IO.File]::ReadAllBytes($file)
            Send $stream 200 (Mime ([IO.Path]::GetExtension($file))) $bytes
          }
        }
      } catch {
      } finally {
        if ($client) { $client.Close() }
      }
    }
  }

  $runspace = [runspacefactory]::CreateRunspace()
  $runspace.Open()
  $server = [powershell]::Create()
  $server.Runspace = $runspace
  [void]$server.AddScript($serve).AddArgument($listener).AddArgument($gameRoot).AddArgument($resultPath)
  [void]$server.BeginInvoke()

  $exe = Find-Browser
  $page = "http://127.0.0.1:$port/index.html?benchmark=1"
  $argLine = @(
    "--user-data-dir=`"$profile`"",
    "--no-first-run",
    "--disable-extensions",
    "--autoplay-policy=no-user-gesture-required",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--disable-features=CalculateNativeWinOcclusion",
    "--window-size=1920,1080",
    "--window-position=0,0",
    "`"$page`""
  ) -join " "
  $browser = Start-Process -FilePath $exe -ArgumentList $argLine -PassThru

  while (-not (Test-Path -LiteralPath $resultPath) -and (Get-Date) -lt $overallDeadline) {
    if ($browser.HasExited) { break }
    Start-Sleep -Milliseconds 400
  }
  if (-not (Test-Path -LiteralPath $resultPath)) { throw "Benchmark timed out." }

  $json = (Get-Content -LiteralPath $resultPath -Raw).Trim()
  $r = $json | ConvertFrom-Json
  Write-Output $json
  if (-not $r.ok) { exit 1 }
  if ($r.preset -ne "high" -and $r.preset -ne "medium" -and $r.preset -ne "low") { exit 1 }
}
catch {
  Write-Output ("{`"ok`":false,`"errors`":[`"" + ($_.Exception.Message -replace '"','') + "`"]}")
  exit 1
}
finally {
  if ($browser) { Stop-Tree $browser.Id }
  if ($listener) { try { $listener.Stop() } catch {} }
  if ($server) { try { $server.Stop(); $server.Dispose() } catch {} }
  if ($root -and (Test-Path -LiteralPath $root)) { Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue }
}
