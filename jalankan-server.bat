@echo off
rem Menyalakan server Ngomong English. Klik dua kali file ini, atau jalankan dari terminal.
setlocal
cd /d "%~dp0"
title Ngomong English - server

where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js belum terpasang. Unduh versi LTS di https://nodejs.org lalu jalankan file ini lagi.
  pause
  exit /b 1
)

if not exist node_modules (
  echo [1/3] Memasang paket untuk pertama kali, tunggu beberapa menit...
  call npm install
  if errorlevel 1 (
    echo [X] npm install gagal. Periksa koneksi internet lalu coba lagi.
    pause
    exit /b 1
  )
)

if not exist .env.local (
  echo [2/3] Membuat .env.local dengan SESSION_SECRET acak...
  node -e "const fs=require('fs');const c=require('crypto');fs.writeFileSync('.env.local',fs.readFileSync('.env.example','utf8').replace(/^SESSION_SECRET=.*$/m,'SESSION_SECRET='+c.randomBytes(32).toString('hex')))"
)

echo [3/3] Menyalakan server. Buka alamat "Local:" yang muncul di bawah (biasanya http://localhost:3000).
echo       Untuk mematikan server: tekan Ctrl+C di jendela ini, atau tutup jendelanya.
echo.
call npm run dev
pause
