<#
.SYNOPSIS
    Puts a published version of ZARC AI Bridge on the site: its version, size, SHA-256 and link,
    and the licence agreement that is inside the package.

.DESCRIPTION
    People download the package from its release on GitHub, because GitHub counts release files and
    this site cannot. So publish the version there first, with new-release.ps1 in the folder of
    ZARC-AI/bridge, which is expected beside this one. This script stops if the release is not there
    or holds a different file.

    Everything the site says about the current Bridge comes from the package itself, so the two
    cannot disagree. It changes:

      docs\js\data.js                  the BRIDGE block
      docs\index.html                  the version line beside the download button
      docs\bridge\index.html           the version, file, size, SHA-256, link and commands
      docs\licence\index.html          the agreement, from EULA.md in the package

    Look at the pages, then commit and push.

.EXAMPLE
    .\tools\set-bridge.ps1 -Package C:\path\to\dist\ZARC-AI-Bridge-One-0.3.0.mcpb
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Package,
    # The folder of ZARC-AI/bridge.
    [string]$Bridge,
    # To see the pages before the version is published.
    [switch]$NotPublishedYet
)

$ErrorActionPreference = 'Stop'
$site = Join-Path (Split-Path $PSScriptRoot -Parent) 'docs'
$utf8 = New-Object Text.UTF8Encoding($false)
$Package = (Resolve-Path $Package).Path
if (-not $Bridge) { $Bridge = Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) 'bridge' }
if (-not (Test-Path (Join-Path $Bridge 'tools\package.ps1'))) { throw "Clone https://github.com/ZARC-AI/bridge beside this folder, or say where it is with -Bridge." }
. (Join-Path $Bridge 'tools\package.ps1')

Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($Package)
try {
    function Read-Entry([string]$Name) {
        $entry = $zip.GetEntry($Name)
        if (-not $entry) { throw "$Name is not in the package." }
        $reader = New-Object IO.StreamReader($entry.Open(), [Text.Encoding]::UTF8)
        try { $reader.ReadToEnd() } finally { $reader.Dispose() }
    }
    $agreement = Read-Entry 'EULA.md'
}
finally { $zip.Dispose() }

$about = Read-Package $Package
$version = $about.Version; $file = $about.FileName; $bytes = $about.Bytes; $sha = $about.Sha256
$size = '{0:N1} MB' -f ($bytes / 1e6)

$url = "https://github.com/ZARC-AI/bridge/releases/download/v$version/$file"
if (-not $NotPublishedYet) {
    $release = Invoke-RestMethod "https://api.github.com/repos/ZARC-AI/bridge/releases/tags/v$version" -Headers @{ 'User-Agent' = 'zarcai-tech' }
    $stored = @($release.assets | Where-Object { $_.name -eq $file })
    if ($stored.Count -ne 1 -or $stored[0].digest -ne "sha256:$sha") { throw "The release v$version on GitHub does not hold this package." }
}

function Edit-Page([string]$Path, [object[]]$Changes) {
    $full = Join-Path $site $Path
    $text = [IO.File]::ReadAllText($full)
    foreach ($change in $Changes) {
        $pattern = [regex]$change[0]; $with = $change[1]
        if (-not $pattern.IsMatch($text)) { throw "$Path has no place for: $($change[0])" }
        $text = $pattern.Replace($text, [Text.RegularExpressions.MatchEvaluator] { param($m) $m.Groups[1].Value + $with + $m.Groups[2].Value }, 1)
    }
    [IO.File]::WriteAllText($full, $text, $utf8)
    "  $Path"
}
function Mark([string]$Name) { "(data-bridge=""$Name"">)[^<]*(<)" }

"ZARC AI Bridge $version, $size, SHA-256 $sha"
Edit-Page 'js/data.js' @(
    , @("(export const BRIDGE = \{\s*version: ')[^']*(')", $version)
    , @("(\bbytes: )\d+(,)", "$bytes")
    , @("(\burl: ')[^']*\.mcpb(')", $url)
    , @("(\bsha256: ')[^']*(')", $sha))
Edit-Page 'index.html' @(, @("(data-version>)[^<]*(<)", "Version $version, $([math]::Round($bytes / 1e6)) MB."))
Edit-Page 'bridge/index.html' @(
    , @((Mark 'version'), $version)
    , @((Mark 'file'), $file)
    , @((Mark 'size'), $size)
    , @((Mark 'sha'), $sha)
    , @('(data-bridge="url" href=")[^"]*(")', $url)
    , @('(data-bridge="hash-command">Get-FileHash "\$HOME\\Downloads\\)[^"]*(")', $file)
    , @('(tar -xf "\$HOME\\Downloads\\)[^"]*(")', $file))

# The agreement: headings, paragraphs, bullets, bold, code and links are all EULA.md uses.
function ConvertTo-Inline([string]$Text) {
    $t = $Text.Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;')
    $t = [regex]::Replace($t, '&lt;(https://[^&\s]+)&gt;', '<a href="$1">$1</a>')
    $t = [regex]::Replace($t, '\*\*([^*]+)\*\*', '<strong>$1</strong>')
    $t = [regex]::Replace($t, '(?<!\*)\*([^*]+)\*(?!\*)', '<em>$1</em>')
    [regex]::Replace($t, '`([^`]+)`', '<code>$1</code>')
}
$html = New-Object Collections.Generic.List[string]

# The site shows one address, EMAIL in data.js. A package from before a change of address still
# names the earlier one, so the page gives the current one and says so.
$email = [regex]::Match([IO.File]::ReadAllText((Join-Path $site 'js/data.js')), "EMAIL = '([^']+)'").Groups[1].Value
$inPackage = [regex]::Match($agreement, '(?s)\n## \d+\. Contact\b.*?\*\*([^*\s]+@[^*\s]+)\*\*').Groups[1].Value
$moved = $email -and $inPackage -and $email -ne $inPackage
if ($moved) { $agreement = $agreement.Replace("**$inPackage**", "**$email**") }

foreach ($block in ($agreement -replace "`r`n", "`n").Trim() -split "\n\s*\n") {
    $b = $block.Trim("`n")
    if ($b -match '^# (.+)$') { $html.Add("<h1>$(ConvertTo-Inline ($Matches[1] -replace '^ZARC AI Bridge \S+ ', ''))</h1>") }
    elseif ($b -match '^## (.+)$') { $html.Add("<h2>$(ConvertTo-Inline $Matches[1])</h2>") }
    elseif ($b -eq '---') { $html.Add('<hr>') }
    else {
        # A paragraph, a list, or a paragraph that leads straight into a list.
        $lines = $b -split "\n"; $para = @(); $items = @()
        foreach ($line in $lines) {
            if ($line -match '^- (.+)$') { $items += $Matches[1] }
            elseif ($items.Count) { $items[-1] += ' ' + $line.Trim() }
            else { $para += $line.Trim() }
        }
        if ($para) { $html.Add("<p>$(ConvertTo-Inline ($para -join ' '))</p>") }
        if ($items) { $html.Add("<ul>`n" + (($items | ForEach-Object { "<li>$(ConvertTo-Inline $_)</li>" }) -join "`n") + "`n</ul>") }
    }
}
if ($moved) { $html.Add("<p class=`"fine`">The copy inside version $version gives an earlier email address, which still works.</p>") }
$page = Join-Path $site 'licence/index.html'
$text = [IO.File]::ReadAllText($page)
$mark = [regex]'(?s)(<!-- agreement -->\n).*?(<!-- /agreement -->)'
if (-not $mark.IsMatch($text)) { throw 'licence/index.html has no <!-- agreement --> marks.' }
$body = ($html -join "`n") + "`n"
$text = $mark.Replace($text, [Text.RegularExpressions.MatchEvaluator] { param($m) $m.Groups[1].Value + $body + $m.Groups[2].Value }, 1)
[IO.File]::WriteAllText($page, $text, $utf8)
"  licence/index.html"
"  The download: $url"
