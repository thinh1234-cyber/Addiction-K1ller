@echo off
echo ==========================================================
echo   Compiling Addiction K1ller Native C++ WebView2 & Launcher
echo ==========================================================

if not exist bin mkdir bin
if not exist bin\desktop_ui xcopy /E /I /Y ..\desktop_ui bin\desktop_ui >nul

echo.
echo [1/2] Compiling Core Engine: desktop_cpp/bin/AddictionK1llerCore.exe ...
g++ -O2 -std=c++17 -Wall -municode ^
    -finput-charset=UTF-8 -fexec-charset=UTF-8 ^
    -Iwebview2_sdk/build/native/include ^
    src/main.cpp ^
    src/config.cpp ^
    src/process_killer.cpp ^
    src/device_tracker.cpp ^
    src/gui.cpp ^
    webview2_sdk/build/native/x64/WebView2Loader.dll.lib ^
    -o bin/"AddictionK1llerCore.exe" ^
    -luser32 -lshell32 -lpsapi -lcomdlg32 -lws2_32 -lgdi32 -lgdiplus -lole32 -lshlwapi -luuid -lcomctl32 -mwindows

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to compile Core Engine!
    exit /b %ERRORLEVEL%
)

echo.
echo [2/2] Compiling Launcher: Addiction K1ller.exe ...
g++ -O2 -std=c++17 -Wall -municode ^
    -finput-charset=UTF-8 -fexec-charset=UTF-8 ^
    ../launcher/launcher.cpp ^
    -o "../Addiction K1ller.exe" ^
    -luser32 -mwindows

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to compile Launcher!
    exit /b %ERRORLEVEL%
)

echo.
echo ==========================================================
echo [SUCCESS] Build Complete!
echo Core Binary : desktop_cpp/bin/AddictionK1llerCore.exe
echo Launcher EXE: Addiction K1ller.exe
echo ==========================================================
