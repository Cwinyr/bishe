package com.bishe.admin.controller;

import com.bishe.admin.dto.ApiResult;
import com.bishe.admin.entity.SimulationRecord;
import com.bishe.admin.service.SimulationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/admin/simulations")
public class SimulationController {

    @Autowired
    private SimulationService simulationService;

    @GetMapping
    public ApiResult<List<SimulationRecord>> list() {
        return ApiResult.success(simulationService.findAll());
    }

    @GetMapping("/{id}")
    public ApiResult<SimulationRecord> detail(@PathVariable Integer id) {
        return ApiResult.success(simulationService.findById(id));
    }

    @PostMapping("/record")
    public ApiResult<Void> recordSimulation(@RequestBody Map<String, Object> data) {
        SimulationRecord record = new SimulationRecord();
        record.setRunId("SIM-" + UUID.randomUUID().toString().substring(0, 8));
        record.setSimType("前端模拟");
        record.setStatus("completed");
        record.setStartedAt(LocalDateTime.now());
        record.setFinishedAt(LocalDateTime.now());

        if (data.containsKey("rainDuration"))
            record.setRainDuration(toDouble(data.get("rainDuration")));
        if (data.containsKey("rainIntensity"))
            record.setRainIntensity(toDouble(data.get("rainIntensity")));
        if (data.containsKey("returnPeriod"))
            record.setReturnPeriod(toDouble(data.get("returnPeriod")));

        String summary = String.format("{\"floodedCount\":%s,\"maxDepth\":%s,\"totalRunoff\":%s}",
                data.getOrDefault("floodedCount", 0),
                data.getOrDefault("maxDepth", 0),
                data.getOrDefault("totalRunoff", 0));
        record.setResultSummary(summary);

        simulationService.add(record);
        return ApiResult.success();
    }

    @DeleteMapping("/{id}")
    public ApiResult<Void> delete(@PathVariable Integer id) {
        simulationService.delete(id);
        return ApiResult.success();
    }

    @GetMapping("/stats")
    public ApiResult<Map<String, Object>> stats() {
        return ApiResult.success(simulationService.getStats());
    }

    private Double toDouble(Object val) {
        if (val == null) return null;
        if (val instanceof Number) return ((Number) val).doubleValue();
        try { return Double.parseDouble(val.toString()); } catch (Exception e) { return null; }
    }
}
