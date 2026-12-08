package com.example.smp.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import javax.sql.DataSource;
import java.sql.Connection;

@RestController
public class DbTestController {

    @Autowired
    private DataSource dataSource;

    @GetMapping("/test-db")
    public String testDb() {
        try (Connection conn = dataSource.getConnection()) {
            return "数据库连接成功! MySQL版本: " + conn.getMetaData().getDatabaseProductVersion();
        } catch (Exception e) {
            return "数据库连接失败: " + e.getMessage();
        }
    }
}