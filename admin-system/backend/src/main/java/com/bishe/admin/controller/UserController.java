package com.bishe.admin.controller;

import com.bishe.admin.dto.ApiResult;
import com.bishe.admin.entity.User;
import com.bishe.admin.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin/users")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping
    public ApiResult<List<User>> list() {
        return ApiResult.success(userService.findAll());
    }

    @GetMapping("/{id}")
    public ApiResult<User> detail(@PathVariable Integer id) {
        return ApiResult.success(userService.findById(id));
    }

    @PutMapping("/{id}")
    public ApiResult<Void> update(@PathVariable Integer id, @RequestBody User user) {
        user.setId(id);
        userService.update(user);
        return ApiResult.success();
    }

    @PutMapping("/{id}/status")
    public ApiResult<Void> updateStatus(@PathVariable Integer id, @RequestParam Integer status) {
        userService.updateStatus(id, status);
        return ApiResult.success();
    }

    @DeleteMapping("/{id}")
    public ApiResult<Void> delete(@PathVariable Integer id) {
        userService.delete(id);
        return ApiResult.success();
    }
}
