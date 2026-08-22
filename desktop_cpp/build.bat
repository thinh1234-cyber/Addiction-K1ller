@echo off
echo ===================================================
echo   Compiling Addiction K1ller Native C++ Desktop App
echo ===================================================

if not exist bin mkdir bin

g++ -O2 -std=c++17 -Wall ^
    src/main.cpp ^
    src/config.cpp ^
    src/process_killer.cpp ^
    src/device_tracker.cpp ^
    src/gui.cpp ^
    -o bin/"Addiction K1ller.exe" ^
    -luser32 -lshell32 -lpsapi -lcomdlg32 -lws2_32 -lgdi32 -mwindows

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] Compiled successfully! Output: desktop_cpp/bin/Addiction K1ller.exe
) else (
    echo.
    echo [ERROR] Compilation failed!
)
