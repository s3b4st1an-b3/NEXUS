param([switch]$Split,[switch]$Web)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$env:JAVA_HOME=if ($env:JAVA_HOME){$env:JAVA_HOME}else{'C:/Program Files/Android/Android Studio/jbr'}
$flutter=if(Get-Command flutter -ErrorAction SilentlyContinue){'flutter'}else{"$env:LOCALAPPDATA/NexusMobileTools/flutter/bin/flutter.bat"}
Push-Location "$root/game"
try{
 if($Web){
 & $flutter build web --release --base-href /ghost-survivor/ --no-web-resources-cdn
 if($LASTEXITCODE){throw 'Web build failed'}
 python "$PSScriptRoot/package_web.py"
 if($LASTEXITCODE){throw 'Cache generation failed'}
 }else{
 . "$PSScriptRoot/signing.ps1"
 $opts=@('build','apk','--release')
 if($Split){$opts+='--split-per-abi'}
 & $flutter @opts
 if($LASTEXITCODE){throw 'Android build failed'}
 $dir=Join-Path $root 'releases/android';New-Item -ItemType Directory -Force $dir|Out-Null
 if($Split){Copy-Item build/app/outputs/flutter-apk/app-*-release.apk $dir}else{Copy-Item build/app/outputs/flutter-apk/app-release.apk "$dir/nexus-ghost-survivor.apk"}
 }
}finally{Pop-Location;Remove-Item Env:NEXUS_SIGNING_PASSWORD -ErrorAction SilentlyContinue}

