$ErrorActionPreference = "Stop"

$jdkDir = "C:\Users\Sye Kumar\AppData\Local\Programs\jdk21\jdk-21.0.4+7"
$sdkDir = "C:\Users\Sye Kumar\AppData\Local\Android\Sdk"
$gradleBin = "C:\Users\Sye Kumar\AppData\Local\Programs\gradle-8.14.3\bin\gradle.bat"
$projectRoot = Split-Path -Parent $PSScriptRoot

$env:JAVA_HOME = $jdkDir
$env:ANDROID_HOME = $sdkDir
$env:ANDROID_SDK_ROOT = $sdkDir
$env:PATH = "$jdkDir\bin;$sdkDir\platform-tools;$env:PATH"

$adb = "$sdkDir\platform-tools\adb.exe"

Write-Host "=== 1. Building Web Frontend ==="
Set-Location $projectRoot
& npm run build

Write-Host "=== 2. Syncing Capacitor Android Project ==="
& npx cap sync android

Write-Host "=== 3. Building Debug APK with Gradle ==="
Set-Location "$projectRoot\android"
& $gradleBin assembleDebug

$apkPath = "$projectRoot\android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apkPath) {
    $apkSize = (Get-Item $apkPath).Length / 1MB
    Write-Host "APK Built Successfully! Size: $([math]::Round($apkSize, 2)) MB"
    Write-Host "APK Location: $apkPath"
} else {
    Write-Error "APK file not found after build!"
}

Write-Host "=== 4. Checking Connected Android Device ==="
& $adb devices -l
$devicesOutput = & $adb devices
Write-Host "$devicesOutput"

$deviceMatches = ($devicesOutput -split "`n" | Where-Object { $_ -match "\bdevice\b" -and $_ -notmatch "List of devices" })
if ($deviceMatches.Count -gt 0) {
    Write-Host "=== 5. Setting up USB Port Forwarding for Backend ==="
    & $adb reverse tcp:5001 tcp:5001
    
    Write-Host "=== 6. Installing APK onto Connected Phone ==="
    & $adb install -r $apkPath
    
    Write-Host "=== 7. Launching MoodMusic AI on the phone ==="
    & $adb shell monkey -p com.moodmusic.ai -c android.intent.category.LAUNCHER 1
    Write-Host "Successfully installed and launched on your connected phone!"
} else {
    Write-Host "Device is not ready or not connected. APK is compiled and ready at: $apkPath"
}
