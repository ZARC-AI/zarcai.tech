<#
.SYNOPSIS
    Shows the site on this PC before it is published.

.DESCRIPTION
    Serves the docs folder at http://localhost:8123/ and opens it in your browser. Press Ctrl+C to
    stop. Opening index.html by double-clicking does not work: browsers refuse to run the site's
    scripts from a file.

    With -UpdateLists it does something else: it rewrites the copy of the project, film and tool
    lists that index.html holds for search engines and for visitors without JavaScript. Do that
    after every change to docs\js\data.js. It uses Edge or Chrome, unseen.

.EXAMPLE
    .\tools\preview.ps1

.EXAMPLE
    .\tools\preview.ps1 -UpdateLists
#>
[CmdletBinding()]
param([switch]$UpdateLists, [int]$Port = 8123)

$ErrorActionPreference = 'Stop'
$site = Join-Path (Split-Path $PSScriptRoot -Parent) 'docs'
$address = "http://localhost:$Port/"
$types = @{
    '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
    '.svg' = 'image/svg+xml'; '.webp' = 'image/webp'; '.jpg' = 'image/jpeg'; '.png' = 'image/png'; '.ico' = 'image/x-icon'
    '.woff2' = 'font/woff2'; '.mp4' = 'video/mp4'; '.webmanifest' = 'application/manifest+json'
    '.xml' = 'application/xml'; '.txt' = 'text/plain; charset=utf-8'; '.mcpb' = 'application/octet-stream'
}

function Send-Page($Context) {
    $request = $Context.Request; $response = $Context.Response
    try {
        $path = [Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart('/').Replace('/', '\')
        $root = $site
        if ($path -eq '__lists') {
            $page = [Text.Encoding]::UTF8.GetBytes('<!doctype html><meta charset="utf-8"><body><script type="module" src="/__tools/lists.js"></script>')
            $response.ContentType = $types['.html']; $response.OutputStream.Write($page, 0, $page.Length); return
        }
        if ($path -like '__tools\*') { $root = $PSScriptRoot; $path = $path.Substring(8) }
        $file = [IO.Path]::GetFullPath((Join-Path $root $path))
        if ((Test-Path -LiteralPath $file -PathType Container) -and $file.StartsWith($root)) {
            if ($path -and -not $request.Url.AbsolutePath.EndsWith('/')) { $response.Redirect($request.Url.AbsolutePath + '/'); return }
            $file = Join-Path $file 'index.html'
        }
        if (-not $file.StartsWith($root) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
            $response.StatusCode = 404; $file = Join-Path $site '404.html'
        }
        $type = $types[[IO.Path]::GetExtension($file).ToLowerInvariant()]
        $response.ContentType = if ($type) { $type } else { 'application/octet-stream' }
        $response.AddHeader('Cache-Control', 'no-store')

        $stream = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite')
        try {
            # Films are asked for in parts. Answer with a small part, or one film would hold up the rest.
            $from = [long]0; $count = $stream.Length
            if ($response.StatusCode -eq 200 -and $request.Headers['Range'] -match '^bytes=(\d+)-(\d*)$') {
                $from = [long]$Matches[1]; $to = $stream.Length - 1
                if ($Matches[2]) { $to = [math]::Min($to, [long]$Matches[2]) }
                $count = [math]::Min($to - $from + 1, 2MB)
                $response.StatusCode = 206
                $response.AddHeader('Content-Range', "bytes $from-$($from + $count - 1)/$($stream.Length)")
            }
            $response.ContentLength64 = $count
            [void]$stream.Seek($from, 'Begin')
            $buffer = New-Object byte[] 262144
            while ($count -gt 0) {
                $read = $stream.Read($buffer, 0, [math]::Min($buffer.Length, $count))
                if ($read -le 0) { break }
                $response.OutputStream.Write($buffer, 0, $read); $count -= $read
            }
        }
        finally { $stream.Dispose() }
    }
    catch [Net.HttpListenerException] { }   # the browser changed its mind
    catch [IO.IOException] { }
    finally { try { $response.Close() } catch { } }
}

function Update-Lists([string]$Dom) {
    if ($Dom -notmatch 'data-lists="([^"]+)"') { throw 'The lists did not come through. Is there a mistake in docs\js\data.js?' }
    $lists = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Matches[1])) | ConvertFrom-Json
    $index = Join-Path $site 'index.html'
    $html = [IO.File]::ReadAllText($index)
    foreach ($list in $lists.PSObject.Properties) {
        $mark = [regex]"(?s)([ \t]*)<!-- list:$($list.Name) -->.*?<!-- /list:$($list.Name) -->"
        if (-not $mark.IsMatch($html)) { throw "index.html has no place for the list '$($list.Name)'." }
        $lines = @($list.Value)
        $html = $mark.Replace($html, [Text.RegularExpressions.MatchEvaluator] {
                param($m) $in = $m.Groups[1].Value
                (@("$in<!-- list:$($list.Name) -->") + ($lines | ForEach-Object { "$in$_" }) + "$in<!-- /list:$($list.Name) -->") -join "`n"
            }, 1)
        "  $($list.Name): $([regex]::Matches(($lines -join ''), '<li').Count)"
    }
    [IO.File]::WriteAllText($index, $html, (New-Object Text.UTF8Encoding($false)))
}

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add($address)
$listener.Start()
$browser = $null; $work = $null
try {
    if ($UpdateLists) {
        $exe = @("${env:ProgramFiles}\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe") |
            Where-Object { Test-Path $_ } | Select-Object -First 1
        if (-not $exe) { throw 'This needs Microsoft Edge or Google Chrome.' }
        $work = Join-Path ([IO.Path]::GetTempPath()) ('zarc-lists-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory $work | Out-Null
        $browser = Start-Process $exe -PassThru -WindowStyle Hidden -RedirectStandardOutput "$work\dom.html" -RedirectStandardError "$work\log.txt" -ArgumentList @(
            '--headless=new', '--no-first-run', '--disable-gpu', "--user-data-dir=""$work\profile""", '--dump-dom', "${address}__lists")
    }
    else {
        "The site is at $address  Press Ctrl+C to stop."
        Start-Process $address
    }
    $next = $listener.GetContextAsync()
    $end = (Get-Date).AddSeconds(45)
    while ($true) {
        if ($next.Wait(200)) { $context = $next.Result; $next = $listener.GetContextAsync(); Send-Page $context }
        elseif ($browser -and $browser.HasExited) { break }
        if ($browser -and (Get-Date) -gt $end) { $browser.Kill(); throw 'The browser did not answer in time.' }
    }
    'Lists in index.html:'
    $dom = $null # the browser may hold its output for a moment after it has closed
    for ($i = 0; $null -eq $dom; $i++) { try { $dom = [IO.File]::ReadAllText("$work\dom.html") } catch [IO.IOException] { if ($i -ge 25) { throw }; Start-Sleep -Milliseconds 200 } }
    Update-Lists $dom
}
finally {
    $listener.Close()
    if ($work) { Start-Sleep -Milliseconds 400; Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue }
}
