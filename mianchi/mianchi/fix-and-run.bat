@echo off
chcp 65001
echo ========================================
echo 修复前端项目并启动
echo ========================================
echo.

cd /d "%~dp0"

echo [1/4] 删除 pnpm-lock.yaml...
if exist pnpm-lock.yaml del /f /q pnpm-lock.yaml
echo 完成！
echo.

echo [2/4] 删除旧的 node_modules（这可能需要几分钟）...
if exist node_modules (
    rd /s /q node_modules
    echo 完成！
) else (
    echo node_modules 不存在，跳过
)
echo.

echo [3/4] 使用 npm 安装依赖（这可能需要几分钟）...
call npm install
if %errorlevel% neq 0 (
    echo 安装失败！请检查网络连接
    pause
    exit /b 1
)
echo 完成！
echo.

echo [4/4] 启动开发服务器...
echo 服务器将运行在 http://localhost:8089
echo 按 Ctrl+C 可以停止服务器
echo.
call npm run dev

pause
