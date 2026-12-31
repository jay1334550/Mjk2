@echo off
setlocal
set "TOOLS=%~dp0..\..\tools"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo .NET Framework C# compiler not found.
  pause
  exit /b 1
)
if not exist "%TOOLS%\git-posts.exe" (
  "%CSC%" /nologo /target:winexe /out:"%TOOLS%\git-posts.exe" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "%TOOLS%\git-posts.cs"
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
start "" "%TOOLS%\git-posts.exe"
