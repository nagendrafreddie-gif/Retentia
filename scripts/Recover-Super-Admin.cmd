@echo off
rem Double-click to recover the Retentia Super Admin sign-in (see docs\Super-Admin-Recovery-Guide.md)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0recover-superadmin.ps1"
