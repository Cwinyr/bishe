@echo off
chcp 65001 >nul
echo ============================================
echo 启动新后端（确保旧进程已停止）
echo ============================================
echo.

cd /d c:\Users\Administrator\Desktop\bishe\mianchi\s-m-p

echo 正在启动后端...
echo.
echo 等待启动完成，看到以下信息表示成功：
echo   ✅ Started SMPApplication in X.XXX seconds
echo   ✅ Tomcat started on port(s): 8081 (http)
echo   ✅ Mapped "{[/api/swmm/run],methods=[POST]}"
echo.

mvn clean spring-boot:run

pause
