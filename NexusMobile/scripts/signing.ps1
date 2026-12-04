$ErrorActionPreference='Stop'
# Stored with the user's Windows profile, outside the source and release directories.
$vault=Join-Path $env:LOCALAPPDATA 'NexusMobileTools/signing'
New-Item -Force -Type Directory $vault | Out-Null
$currentIdentity=[System.Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls $vault /inheritance:r /grant:r ("${currentIdentity}:(OI)(CI)F") | Out-Null
if ($LASTEXITCODE) { throw 'Cannot protect signing directory' }
$secretFile=Join-Path $vault 'password.dpapi'
$keyFile=Join-Path $vault 'ghost-release.p12'
if (!(Test-Path $secretFile)) {
 if (Test-Path $keyFile) { throw 'Existing key requires its original password' }
 $bytes=New-Object byte[] 32
 $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
 $rng.GetBytes($bytes)
 (ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force) | ConvertFrom-SecureString | Set-Content $secretFile
}
$secret=Get-Content $secretFile | ConvertTo-SecureString
$env:NEXUS_SIGNING_PASSWORD=[Net.NetworkCredential]::new('',$secret).Password
$env:NEXUS_KEYSTORE=$keyFile
if (!(Test-Path $keyFile)) {
 & "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -alias nexus -keystore $keyFile -storetype PKCS12 -storepass:env NEXUS_SIGNING_PASSWORD -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=NEXUS Ghost Survivor'
 if($LASTEXITCODE){throw 'Key generation failed'}
}
