@echo off
echo ========================================================
echo   Rent_A_Basa Rental Platform - Starting Local Web Server
echo ========================================================
echo.
echo Starting local web server at http://localhost:8000
echo You can open http://localhost:8000 in your browser.
echo Press Ctrl+C in this window to stop the server anytime.
echo.
start http://localhost:8000
python -m http.server 8000
