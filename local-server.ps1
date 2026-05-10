param(
  [int]$Port = 3001
)

$root = (Get-Location).Path
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Parse("127.0.0.1"), $Port)
$listener.Start()
Write-Host "Serving $root at http://127.0.0.1:$Port/"

$contentTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".js" = "application/javascript; charset=utf-8"
  ".txt" = "text/plain; charset=utf-8"
}

function Send-Response {
  param(
    [System.Net.Sockets.NetworkStream]$Stream,
    [int]$Status,
    [string]$StatusText,
    [byte[]]$Body,
    [string]$ContentType
  )

  $header = "HTTP/1.1 $Status $StatusText`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nConnection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  $Stream.Write($Body, 0, $Body.Length)
}

try {
  while ($true) {
    $client = $null
    $stream = $null

    try {
      $client = $listener.AcceptTcpClient()
      $stream = $client.GetStream()
      $buffer = New-Object byte[] 8192
      $read = $stream.Read($buffer, 0, $buffer.Length)
      if ($read -le 0) {
        continue
      }

      $request = [System.Text.Encoding]::ASCII.GetString($buffer, 0, $read)
      $requestLine = ($request -split "`r`n")[0]
      $parts = $requestLine -split " "
      $urlPath = if ($parts.Length -ge 2) { $parts[1] } else { "/" }

      if ($urlPath -eq "/") {
        $urlPath = "/index.html"
      }

      $relativePath = [Uri]::UnescapeDataString($urlPath.TrimStart("/")).Replace("/", [IO.Path]::DirectorySeparatorChar)
      $fullPath = [IO.Path]::GetFullPath((Join-Path $root $relativePath))

      if (-not $fullPath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
        Send-Response $stream 403 "Forbidden" $body "text/plain; charset=utf-8"
      } elseif (Test-Path -LiteralPath $fullPath -PathType Leaf) {
        $extension = [IO.Path]::GetExtension($fullPath)
        $contentType = if ($contentTypes.ContainsKey($extension)) { $contentTypes[$extension] } else { "application/octet-stream" }
        $body = [IO.File]::ReadAllBytes($fullPath)
        Send-Response $stream 200 "OK" $body $contentType
      } else {
        $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        Send-Response $stream 404 "Not Found" $body "text/plain; charset=utf-8"
      }
    }
    catch {
      Write-Host "Request failed: $($_.Exception.Message)"
    }
    finally {
      if ($stream) {
        $stream.Close()
      }
      if ($client) {
        $client.Close()
      }
    }
  }
}
finally {
  $listener.Stop()
}
