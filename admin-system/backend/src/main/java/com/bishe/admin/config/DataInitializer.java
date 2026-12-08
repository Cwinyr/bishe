package com.bishe.admin.config;

import com.bishe.admin.entity.User;
import com.bishe.admin.mapper.UserMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserMapper userMapper;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Override
    public void run(String... args) {
        createDefaultUser("admin", "admin123", "系统管理员", "admin");
        createDefaultUser("user", "user123", "普通用户", "user");
    }

    private void createDefaultUser(String username, String password, String realName, String role) {
        if (userMapper.findByUsername(username) != null) {
            return;
        }
        User user = new User();
        user.setUsername(username);
        user.setPassword(encoder.encode(password));
        user.setRealName(realName);
        user.setRole(role);
        user.setStatus(1);
        userMapper.insert(user);
        System.out.println("[初始化] 创建默认用户: " + username + " / " + password);
    }
}
