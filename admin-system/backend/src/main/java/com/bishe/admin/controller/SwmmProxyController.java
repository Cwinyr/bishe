package com.bishe.admin.controller;

import com.bishe.admin.entity.SimulationRecord;
import com.bishe.admin.mapper.SimulationRecordMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/**
 * SWMM 请求代理：记录模拟到数据库，然后转发给原始后端 (8081)
 */
@RestController
@RequestMapping("/api/swmm")
public class SwmmProxyController {

    private static final String ORIGIN_BACKEND = "http://localhost:8081";

    @Autowired
    private SimulationRecordMapper recordMapper;

    private final RestTemplate restTemplate = new RestTemplate();

    @PostMapping("/run")
    public ResponseEntity<String> proxyRun(@RequestBody String body, HttpServletRequest request) {
        SimulationRecord record = new SimulationRecord();
        record.setRunId("SIM-" + UUID.randomUUID().toString().substring(0, 8));
        record.setSimType("SWMM");
        record.setStatus("running");
        record.setStartedAt(LocalDateTime.now());

        try {
            parseAndSetParams(body, record);
        } catch (Exception ignored) {
        }

        recordMapper.insert(record);

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> entity = new HttpEntity<>(body, headers);

            ResponseEntity<String> response = restTemplate.exchange(
                    ORIGIN_BACKEND + "/api/swmm/run",
                    HttpMethod.POST, entity, String.class);

            recordMapper.updateStatus(record.getId(), "completed");
            return response;
        } catch (Exception e) {
            recordMapper.updateStatus(record.getId(), "failed");
            return ResponseEntity.status(502).body("{\"error\":\"原始后端不可用: " + e.getMessage() + "\"}");
        }
    }

    @GetMapping("/{runId}/inp")
    public ResponseEntity<byte[]> proxyInp(@PathVariable String runId) {
        return forwardGet("/api/swmm/" + runId + "/inp");
    }

    @GetMapping("/{runId}/rpt")
    public ResponseEntity<byte[]> proxyRpt(@PathVariable String runId) {
        return forwardGet("/api/swmm/" + runId + "/rpt");
    }

    @GetMapping("/{runId}/out")
    public ResponseEntity<byte[]> proxyOut(@PathVariable String runId) {
        return forwardGet("/api/swmm/" + runId + "/out");
    }

    private ResponseEntity<byte[]> forwardGet(String path) {
        try {
            return restTemplate.getForEntity(ORIGIN_BACKEND + path, byte[].class);
        } catch (Exception e) {
            return ResponseEntity.status(502).body(("原始后端不可用: " + e.getMessage()).getBytes());
        }
    }

    @SuppressWarnings("unchecked")
    private void parseAndSetParams(String body, SimulationRecord record) {
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            Map<String, Object> map = mapper.readValue(body, Map.class);

            if (map.containsKey("rainDuration")) {
                record.setRainDuration(toDouble(map.get("rainDuration")));
            }
            if (map.containsKey("totalRain") || map.containsKey("rainIntensity")) {
                Object val = map.getOrDefault("rainIntensity", map.get("totalRain"));
                record.setRainIntensity(toDouble(val));
            }
            if (map.containsKey("returnPeriod")) {
                record.setReturnPeriod(toDouble(map.get("returnPeriod")));
            }
        } catch (Exception ignored) {
        }
    }

    private Double toDouble(Object val) {
        if (val == null) return null;
        if (val instanceof Number) return ((Number) val).doubleValue();
        try { return Double.parseDouble(val.toString()); } catch (Exception e) { return null; }
    }
}
