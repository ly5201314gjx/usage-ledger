@echo off
setlocal
cd /d "%~dp0"
start "Usage Ledger Relay" /min "C:\Program Files\nodejs\node.exe" "%~dp0relay\relay.mjs"
echo Usage Ledger Relay started at http://127.0.0.1:8787
echo Keep this window open if you are using the temporary remote tunnel.
pause
