package com.bishe.admin.service;

import com.bishe.admin.dto.LoginRequest;
import com.bishe.admin.dto.LoginResponse;
import com.bishe.admin.entity.User;
import com.bishe.admin.mapper.UserMapper;
import com.bishe.admin.util.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private JwtUtil jwtUtil;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public LoginResponse login(LoginRequest req) {
        User user = userMapper.findByUsername(req.getUsername());
        if (user == null) {
            throw new RuntimeException("用户不存在");
        }
        if (user.getStatus() != 1) {
            throw new RuntimeException("账号已被禁用");
        }
        if (!encoder.matches(req.getPassword(), user.getPassword())) {
            throw new RuntimeException("密码错误");
        }
        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), user.getRole());
        return new LoginResponse(token, user.getUsername(), user.getRealName(), user.getRole());
    }

    public User register(User user) {
        if (userMapper.findByUsername(user.getUsername()) != null) {
            throw new RuntimeException("用户名已存在");
        }
        user.setPassword(encoder.encode(user.getPassword()));
        if (user.getRole() == null) user.setRole("user");
        if (user.getStatus() == null) user.setStatus(1);
        userMapper.insert(user);
        user.setPassword(null);
        return user;
    }

    public List<User> findAll() {
        List<User> users = userMapper.findAll();
        users.forEach(u -> u.setPassword(null));
        return users;
    }

    public User findById(Integer id) {
        User user = userMapper.findById(id);
        if (user != null) user.setPassword(null);
        return user;
    }

    public void update(User user) {
        userMapper.update(user);
    }

    public void updateStatus(Integer id, Integer status) {
        userMapper.updateStatus(id, status);
    }

    public void delete(Integer id) {
        userMapper.delete(id);
    }

    public int count() {
        return userMapper.count();
    }
}
