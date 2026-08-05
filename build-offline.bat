@echo off
echo ============================================
echo  BUILD OFFLINE INSTALLER
echo  Pemanggil Siswa SD Priangan Istiqamah
echo ============================================
echo.

echo [1/3] Cleaning old dist-offline...
if exist "dist-offline" rmdir /s /q "dist-offline"
echo Done.

echo.
echo [2/3] Building offline installer...
call npx electron-builder --win nsis --config electron-builder-offline.json
echo.

echo [3/3] Build complete!
echo.
echo Output: dist-offline\PemanggilSiswa-Offline-Setup.exe
echo.
pause