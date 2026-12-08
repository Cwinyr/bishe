@echo off
chcp 65001 >nul
echo ============================================
echo 🔥 一键重启后端 - 完整流程
echo ============================================
echo.

echo [第1步] 停止旧的后端进程（PID 19804）
echo ----------------------------------------
taskkill /F /PID 19804 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ 旧进程已停止
) else (
    echo ⚠️  旧进程可能已经停止或需要管理员权限
)
echo.

echo [等待2秒...]
timeout /t 2 /nobreak >nul
echo.

echo [第2步] 检查端口8081是否释放
echo ----------------------------------------
netstat -ano | findstr :8081 >nul
if %errorlevel% equ 0 (
    echo ⚠️  端口8081仍被占用，请手动停止相关进程
    echo     使用任务管理器查看并结束占用8081端口的进程
    pause
    exit /b 1
) else (
    echo ✅ 端口8081已释放
)
echo.

echo [第3步] 启动新的后端服务
echo ----------------------------------------
echo ⚠️  请在IDEA中手动启动后端：
echo.
echo     1. 打开 IDEA
echo     2. 找到 SMPApplication.java
echo     3. 右键 → Run 'SMPApplication'
echo     4. 等待看到 "Started SMPApplication"
echo.
echo ⚠️  或者在新窗口运行：
echo     cd c:\Users\Administrator\Desktop\bishe\mianchi\s-m-p
echo     mvn clean spring-boot:run
echo.
echo ============================================
echo 后续操作：
echo ============================================
echo.
echo [第4步] 刷新前端
echo     1. 浏览器打开 http://localhost:8089/
echo     2. 按 Ctrl + F5 强制刷新
echo     3. 按 F12 打开控制台
echo     4. 点击 "⚡ 开始分析"
echo.
echo [第5步] 验证
echo     控制台应该看到：
echo     📤 发送SWMM请求: {...}
echo     📥 收到响应: {success: true, runId: "..."}
echo.
echo ============================================
pause
