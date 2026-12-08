@echo off
echo ============================================
echo 重启后端服务
echo ============================================
echo.

cd /d c:\Users\Administrator\Desktop\bishe\mianchi\s-m-p

echo 正在启动后端...
echo.

mvn clean spring-boot:run

pause
