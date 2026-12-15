[CmdletBinding()]
param([switch]$Update,[switch]$Offline,[switch]$CheckOnly,[switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if ($Update -and $Offline) { throw 'Update und Offline sind nicht kombinierbar.' }
$web = $PSScriptRoot
$runtime = Join-Path $web '.mausorbit-runtime'
$bundleRoot = Join-Path $web 'portable'
$upstream = 'https://raw.githubusercontent.com/kmzentral-hash/portfolio-website/main/web/portable'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Assert-PlainDirectory([string]$Path) {
    $dir = Get-Item -LiteralPath $Path -Force
    if (!$dir.PSIsContainer -or ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Unerwarteter Verzeichnislink im lokalen Laufzeitordner.'
    }
}
function Write-Status([string]$Message) {
    Write-Host "[MausOrbit] $Message"
    Add-Content -LiteralPath (Join-Path $runtime 'bootstrap.log') -Value ("{0:o} {1}" -f [DateTime]::UtcNow,$Message) -Encoding UTF8
}
function Get-Hash([string]$Path) {
    $stream = [IO.File]::OpenRead($Path)
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() }
    finally { $sha.Dispose(); $stream.Dispose() }
}
function Read-Manifest([string]$Path) {
    if ((Get-Item -LiteralPath $Path).Length -gt 262144) { throw 'Bundle-Metadaten zu gross.' }
    $m = Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json
    if ($m.schema -ne 1 -or $m.revision -notmatch '^\d{10}$' -or
        $m.sha256 -notmatch '^[a-f0-9]{64}$' -or @($m.files.PSObject.Properties).Count -gt 250) {
        throw 'Ungueltige Bundle-Metadaten.'
    }
    foreach ($f in $m.files.PSObject.Properties) {
        if ($f.Name -notmatch '^(?:(?:assets|branding|experience|visuals)/[\w-][\w.-]*|index\.html|favicon\.ico|robots\.txt|sitemap\.xml)$' -or
            $f.Value -notmatch '^[a-f0-9]{64}$') { throw 'Unzulaessiger Bundle-Dateipfad oder Hash.' }
    }
    if (!($m.files.PSObject.Properties.Name -contains 'index.html')) { throw 'Startseite fehlt im Manifest.' }
    return $m
}
function Test-Bundle([string]$Directory,$Meta) {
    if (!(Test-Path -LiteralPath $Directory -PathType Container)) { return $false }
    Assert-PlainDirectory $Directory
    foreach ($f in $Meta.files.PSObject.Properties) {
        $p = Join-Path $Directory $f.Name
        if (!(Test-Path -LiteralPath $p -PathType Leaf)) { return $false }
        $parent = Split-Path -Parent $p
        Assert-PlainDirectory $parent
        $item = Get-Item -LiteralPath $p -Force
        if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
            $item.Length -gt 33554432 -or (Get-Hash $p) -ne $f.Value) { return $false }
    }
    return $true
}
function Get-OfficialFile([string]$Url,[string]$Destination,[int]$Timeout,[long]$Limit) {
    $request = [Net.HttpWebRequest]::Create($Url)
    $request.AllowAutoRedirect = $false
    $request.Timeout = $Timeout * 1000
    $request.ReadWriteTimeout = $Timeout * 1000
    $response = $request.GetResponse()
    try {
        if ([int]$response.StatusCode -ne 200 -or $response.ContentLength -gt $Limit) { throw 'Download abgelehnt.' }
        $inputStream = $response.GetResponseStream()
        $outputStream = [IO.File]::Open($Destination,[IO.FileMode]::CreateNew)
        try {
            $buffer = New-Object byte[] 65536
            $total = 0L
            $watch = [Diagnostics.Stopwatch]::StartNew()
            while (($read = $inputStream.Read($buffer,0,$buffer.Length)) -gt 0) {
                $total += $read
                if ($total -gt $Limit -or $watch.Elapsed.TotalSeconds -gt $Timeout) { throw 'Downloadlimit erreicht.' }
                $outputStream.Write($buffer,0,$read)
            }
        } finally { $outputStream.Dispose(); $inputStream.Dispose() }
    } finally { $response.Dispose() }
}
function Expand-VerifiedBundle([string]$Zip,[string]$Directory,$Meta) {
    if ((Get-Item -LiteralPath $Zip).Length -gt 33554432 -or (Get-Hash $Zip) -ne $Meta.sha256) { throw 'ZIP-Pruefsumme ungueltig.' }
    $z = [IO.Compression.ZipFile]::OpenRead($Zip)
    try {
        $seen = @{}
        $total = 0L
        foreach ($entry in $z.Entries) {
            $name = $entry.FullName
            if ($seen.ContainsKey($name) -or !($Meta.files.PSObject.Properties.Name -ccontains $name)) { throw 'Unerwarteter ZIP-Eintrag.' }
            $total += $entry.Length
            if ($entry.Length -gt 33554432 -or $total -gt 67108864) { throw 'ZIP-Inhalt zu gross.' }
            $seen[$name] = $true
        }
        if ($seen.Count -ne @($Meta.files.PSObject.Properties).Count) { throw 'ZIP unvollstaendig.' }
        $null = New-Item -ItemType Directory -Path $Directory
        foreach ($entry in $z.Entries) {
            $p = Join-Path $Directory $entry.FullName
            $null = New-Item -ItemType Directory -Path (Split-Path -Parent $p) -Force
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$p)
        }
    } finally { $z.Dispose() }
    if (!(Test-Bundle $Directory $Meta)) { throw 'Entpackter Build ist unvollstaendig oder geaendert.' }
}
function Install-Bundle([string]$Zip,[string]$Store,[string]$Manifest,$Meta) {
    $id = '{0}-{1}-{2}' -f $Meta.revision,$Meta.sha256.Substring(0,12),([Guid]::NewGuid().ToString('N'))
    $dir = Join-Path $Store $id
    Expand-VerifiedBundle $Zip $dir $Meta
    Copy-Item -LiteralPath $Manifest -Destination (Join-Path $dir 'bundle.json')
    Copy-Item -LiteralPath $Zip -Destination (Join-Path $dir 'site.zip')
    return @{ Id=$id; Path=$dir; Meta=$Meta }
}
function Find-Node {
    $arch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant()
    $hashes = @{
        x64='48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e'
        arm64='d195496fd982b3eb399836039a4e94a110c887aa500d33ac3e4c0a4f347de096'
    }
    if (!$hashes.ContainsKey($arch)) { throw 'Windows x64 oder ARM64 wird benoetigt.' }
    $installed = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($installed) {
        # Inspect Windows binary metadata; never execute an arbitrary executable to discover its version.
        $v = (Get-Item -LiteralPath $installed.Source).VersionInfo
        if ($v.ProductMajorPart -eq 24 -and $v.ProductMinorPart -ge 24 -and
            $v.ProductName -match '^Node\.js') {
            try { $sig = Get-AuthenticodeSignature -LiteralPath $installed.Source -ErrorAction Stop } catch { $sig = $null }
            if ($sig -and $sig.Status -eq 'Valid' -and $sig.SignerCertificate.Subject -match 'OpenJS Foundation|Node\.js Foundation') { return $installed.Source }
        }
    }
    $node = Join-Path $runtime "node-v24.24.0-$arch.exe"
    if ((Test-Path -LiteralPath $node -PathType Leaf) -and (Get-Hash $node) -eq $hashes[$arch]) { return $node }
    if ($Offline) { throw 'Node.js fehlt oder ist beschaedigt. Fuer den ersten Start ist einmal Internet erforderlich.' }
    Write-Status 'Portable Node-Laufzeit wird direkt von nodejs.org geladen (kein Administrator, kein npm).'
    $tmp = Join-Path $runtime ('node-download-' + [Guid]::NewGuid().ToString('N') + '.tmp')
    try {
        Get-OfficialFile "https://nodejs.org/dist/v24.24.0/win-$arch/node.exe" $tmp 120 134217728
        if ((Get-Hash $tmp) -ne $hashes[$arch]) { throw 'SHA-256 der Node-Laufzeit stimmt nicht.' }
        Move-Item -LiteralPath $tmp -Destination $node -Force
    } finally { if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp } }
    return $node
}
$hasher=[Security.Cryptography.SHA256]::Create()
try { $mutexId = [BitConverter]::ToString($hasher.ComputeHash([Text.Encoding]::UTF8.GetBytes($web.ToLowerInvariant()))).Replace('-','') } finally { $hasher.Dispose() }
$mutex = New-Object Threading.Mutex($false,('Local\MausOrbit-' + $mutexId))
$locked = $false
try {
    try { $locked = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $locked = $true }
    if (!$locked) { Write-Host '[MausOrbit] Diese Kopie laeuft bereits. Andere Prozesse bleiben unveraendert.'; exit 0 }
    $null = New-Item -ItemType Directory -Path $runtime -Force
    Assert-PlainDirectory $runtime
    $log = Join-Path $runtime 'bootstrap.log'
    if ((Test-Path -LiteralPath $log) -and (Get-Item -LiteralPath $log).Length -gt 262144) {
        Move-Item -LiteralPath $log -Destination (Join-Path $runtime 'bootstrap.previous.log') -Force
    }
    $builtIn = Join-Path $bundleRoot 'bundle.json'
    $builtZip = Join-Path $bundleRoot 'site.zip'
    $baseline = Read-Manifest $builtIn
    $pointer = Join-Path $runtime 'current.txt'
    $selected = $null
    if (Test-Path -LiteralPath $pointer -PathType Leaf) {
        try {
            $currentId = (Get-Content -LiteralPath $pointer -Raw).Trim()
            if ($currentId -notmatch '^\d{10}-[a-f0-9]{12}-[a-f0-9]{32}$') { throw 'Ungueltiger Laufzeitschluessel.' }
            $current = Join-Path $runtime $currentId
            Assert-PlainDirectory $current
            $currentManifest = Join-Path $current 'bundle.json'
            $previous = Read-Manifest $currentManifest
            if ([long]$previous.revision -ge [long]$baseline.revision) {
                if (Test-Bundle $current $previous) {
                    $selected = @{Id=$currentId;Path=$current;Meta=$previous}
                } else {
                    Write-Status 'Beschaedigten Website-Build erkannt; Wiederherstellung wird versucht.'
                    $selected = Install-Bundle (Join-Path $current 'site.zip') $runtime $currentManifest $previous
                }
            }
        } catch { Write-Status 'Lokale Laufzeit nicht wiederherstellbar; verwende den mitgelieferten Build.' }
    }
    if (!$selected) { $selected = Install-Bundle $builtZip $runtime $builtIn $baseline }
    $lastCheck = Join-Path $runtime 'update-check.txt'
    $checkDue = !(Test-Path -LiteralPath $lastCheck) -or (Get-Item -LiteralPath $lastCheck).LastWriteTimeUtc -lt [DateTime]::UtcNow.AddDays(-1)
    if (!$Offline -and ($Update -or ($checkDue -and !$CheckOnly))) {
        $downloadId = [Guid]::NewGuid().ToString('N')
        $tempMeta = Join-Path $runtime "$downloadId.json"
        $tempZip = Join-Path $runtime "$downloadId.zip"
        try {
            Set-Content -LiteralPath $lastCheck -Value ([DateTime]::UtcNow.ToString('o'))
            Get-OfficialFile "$upstream/bundle.json" $tempMeta 5 262144
            $remote = Read-Manifest $tempMeta
            if ([long]$remote.revision -gt [long]$selected.Meta.revision) {
                if (!$Update) { Write-Status 'Neuer Website-Build verfuegbar. Anwenden: start.bat -Update.' }
                else {
                    Get-OfficialFile "$upstream/site.zip" $tempZip 45 33554432
                    $selected = Install-Bundle $tempZip $runtime $tempMeta $remote
                    Write-Status "Neuen Build $($remote.revision) geprueft und vorbereitet."
                }
            } elseif ($Update) { Write-Status 'Aktuell; kein neuerer Website-Build.' }
        } catch {
            Write-Status 'Update nicht verfuegbar oder ungueltig; bisheriger Build bleibt erhalten.'
            if ($Update) { throw }
        } finally {
            foreach ($path in @($tempMeta,$tempZip)) { if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path } }
        }
    }
    $node = Find-Node
    $entry = Join-Path $web 'server/portable.mjs'
    & $node $entry $selected.Path '--check-only'
    if ($LASTEXITCODE -ne 0) { throw 'Der lokale HTTP-Gesundheitstest ist fehlgeschlagen.' }
    $newPointer = Join-Path $runtime ([Guid]::NewGuid().ToString('N') + '.pointer')
    [IO.File]::WriteAllText($newPointer,[string]$selected.Id,[Text.Encoding]::ASCII)
    if (Test-Path -LiteralPath $pointer) { [IO.File]::Replace($newPointer,$pointer,(Join-Path $runtime 'previous-pointer.txt')) } else { [IO.File]::Move($newPointer,$pointer) }
    Write-Status "Website-Build $($selected.Meta.revision) verifiziert."
    if (!$CheckOnly) {
        $flags = @()
        if ($NoBrowser) { $flags += '--no-browser' }
        & $node $entry $selected.Path @flags
        if ($LASTEXITCODE -ne 0) { throw 'Der lokale Server konnte nicht gestartet werden.' }
    }
} catch {
    Write-Error ("MausOrbit konnte nicht starten: " + $_.Exception.Message) -ErrorAction Continue
    exit 1
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
