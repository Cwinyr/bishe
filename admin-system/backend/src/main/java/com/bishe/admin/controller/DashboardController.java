package com.bishe.admin.controller;

import com.bishe.admin.dto.ApiResult;
import com.bishe.admin.service.PipelineService;
import com.bishe.admin.service.SimulationService;
import com.bishe.admin.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/admin/dashboard")
public class DashboardController {

    @Autowired
    private UserService userService;

    @Autowired
    private PipelineService pipelineService;

    @Autowired
    private SimulationService simulationService;

    @GetMapping("/overview")
    public ApiResult<Map<String, Object>> overview() {
        Map<String, Object> data = new HashMap<>();
        data.put("userCount", userService.count());
        data.put("pipeline", pipelineService.getStats());
        data.put("simulation", simulationService.getStats());
        return ApiResult.success(data);
    }
}
