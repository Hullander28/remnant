# One-command browser benchmark for a public Remnant commit.
# Example: powershell -File tools\neo-bench.ps1 8f76e99
param(
  [Parameter(Position = 0)]
  [string]$Commit = "main"
)

$ErrorActionPreference = "Stop"
$root = Join-Path ([IO.Path]::GetTempPath()) ("remnant-neo-" + [guid]::NewGuid().ToString("n"))
$profile = Join-Path $root "profile"
$src = Join-Path $root "src"
$resultPath = Join-Path $root "bench-result.json"
$listener = $null
$browser = $null
$port = 0

function Find-Browser {
  $paths = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  )
  foreach ($p in $paths) { if ($p -and (Test-Path $p)) { return $p } }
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
  Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
  Expand-Archive -Path $zip -DestinationPath $src -Force
  $game = Get-ChildItem $src | Where-Object { $_.PSIsContainer } | Select-Object -First 1
  if (-not $game) { throw "Downloaded archive had no source folder." }
  $gameRoot = $game.FullName

  $listener = [System.Net.HttpListener]::new()
  $prefix = $null
  foreach ($tryPort in 8765..8795) {
    try {
      $listener.Prefixes.Clear()
      $listener.Prefixes.Add("http://127.0.0.1:$tryPort/")
      $listener.Start()
      $port = $tryPort
      $prefix = "http://127.0.0.1:$tryPort/"
      break
    } catch {
      if ($listener.IsListening) { $listener.Stop() }
    }
  }
  if (-not $port) { throw "Could not bind a local port." }

  $serve = {
    param($listener, $gameRoot, $resultPath)
    while ($listener.IsListening) {
      $ctx = $listener.GetContext()
      $req = $ctx.Request
      $res = $ctx.Response
      try {
        if ($req.HttpMethod -eq "POST" -and $req.Url.AbsolutePath -eq "/bench-result") {
          $reader = New-Object IO.StreamReader($req.InputStream, $req.ContentEncoding)
          $body = $reader.ReadToEnd()
          [IO.File]::WriteAllText($resultPath, $body)
          $bytes = [Text.Encoding]::UTF8.GetBytes("ok")
          $res.StatusCode = 200
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
          $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart("/"))
          if ([string]::IsNullOrWhiteSpace($rel)) { $rel = "index.html" }
          $file = [IO.Path]::GetFullPath((Join-Path $gameRoot $rel))
          if (-not $file.StartsWith($gameRoot, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) {
            $res.StatusCode = 404
          } else {
            $bytes = [IO.File]::ReadAllBytes($file)
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
          $res.ContentType = switch ($ext) {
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
            $res.StatusCode = 200
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          }
        }
      } catch {
        $res.StatusCode = 500
      } finally {
        $res.Close()
      }
    }
  }

  $runspace = [runspacefactory]::CreateRunspace()
  $runspace.Open()
  $ps = [powershell]::Create()
  $ps.Runspace = $runspace
  [void]$ps.AddScript($serve).AddArgument($listener).AddArgument($gameRoot).AddArgument($resultPath)
  $handle = $ps.BeginInvoke()

  $exe = Find-Browser
  $page = "http://127.0.0.1:$port/index.html?benchmark=1"
  $browser = Start-Process -FilePath $exe -ArgumentList @(
    "--user-data-dir=$profile",
    "--no-first-run",
    "--disable-extensions",
    "--autoplay-policy=no-user-gesture-required",
    "--window-size=1280,720",
    $page
  ) -PassThru

  $deadline = (Get-Date).AddSeconds(200)
  while (-not (Test-Path $resultPath) -and (Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 400
  }
  if (-not (Test-Path $resultPath)) { throw "Benchmark timed out." }

  $r = Get-Content $resultPath -Raw | ConvertFrom-Json
  $normal = $r.normal
  $heavy = $r.heavy
  Write-Output ("ok={0} startupMs={1} gpu={2} preset={3} scale={4}" -f $r.ok, $r.startupMs, $r.gpu, $r.preset, $r.lowestScale)
  if ($normal) { Write-Output ("normal fps={0} low1={1} frames={2} state={3}" -f $normal.avgFps, $normal.low1Fps, $normal.frames, $normal.state) }
  if ($heavy) { Write-Output ("heavy fps={0} low1={1} frames={2} state={3}" -f $heavy.avgFps, $heavy.low1Fps, $heavy.frames, $heavy.state) }
  Write-Output ("narrator triggered={0} played={1} cutscene ok={2} src={3}" -f $r.narrator.triggered, $r.narrator.played, $r.cutscene.ok, $r.cutscene.src)
  if ($r.floors) { Write-Output ("floors " + (($r.floors | ForEach-Object { "$($_.floor):$($_.buildMs)ms" }) -join " ")) }
  if (-not $r.ok) { exit 1 }
}
finally {
  if ($browser -and -not $browser.HasExited) { Stop-Process -Id $browser.Id -Force -ErrorAction SilentlyContinue }
  if ($listener) { try { $listener.Stop(); $listener.Close() } catch {} }
  if ($root -and (Test-Path $root)) { Remove-Item $root -Recurse -Force -ErrorAction SilentlyContinue }
}
