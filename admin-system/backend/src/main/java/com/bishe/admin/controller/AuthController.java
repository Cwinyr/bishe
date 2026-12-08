package com.bishe.admin.controller;

import com.bishe.admin.dto.ApiResult;
import com.bishe.admin.dto.LoginRequest;
import com.bishe.admin.dto.LoginResponse;
import com.bishe.admin.entity.User;
import com.bishe.admin.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @PostMapping("/login")
    public ApiResult<LoginResponse> login(@RequestBody LoginRequest req) {
        try {
            LoginResponse resp = userService.login(req);
            return ApiResult.success(resp);
        } catch (RuntimeException e) {
            return ApiResult.error(401, e.getMessage());
        }
    }

    @PostMapping("/register")
    public ApiResult<User> register(@RequestBody User user) {
        try {
            User created = userService.register(user);
            return ApiResult.success(created);
        } catch (RuntimeException e) {
            return ApiResult.error(e.getMessage());
        }
    }

    @GetMapping("/info")
    public ApiResult<User> getUserInfo(@RequestAttribute("userId") Integer userId) {
        User user = userService.findById(userId);
        return ApiResult.success(user);
    }
}
