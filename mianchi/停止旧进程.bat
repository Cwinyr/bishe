@echo off
echo ============================================
echo 停止旧的后端进程（PID 19804）
echo ============================================
echo.

echo 正在停止进程...
taskkill /F /PID 19804

echo.
if %errorlevel% equ 0 (
    echo [成功] 进程已停止
) else (
    echo [失败] 无法停止进程
    echo.
    echo 可能原因：
    echo 1. 需要管理员权限
    echo 2. 进程已经停止
    echo.
    echo 解决方案：
    echo - 右键此文件，选择"以管理员身份运行"
    echo - 或者使用任务管理器手动停止 PID 19804
)

echo.
echo 按任意键继续...
pause >nul
