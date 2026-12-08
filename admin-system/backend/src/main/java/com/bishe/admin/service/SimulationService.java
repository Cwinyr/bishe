package com.bishe.admin.service;

import com.bishe.admin.entity.SimulationRecord;
import com.bishe.admin.mapper.SimulationRecordMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class SimulationService {

    @Autowired
    private SimulationRecordMapper recordMapper;

    public List<SimulationRecord> findAll() {
        return recordMapper.findAll();
    }

    public SimulationRecord findById(Integer id) {
        return recordMapper.findById(id);
    }

    public SimulationRecord findByRunId(String runId) {
        return recordMapper.findByRunId(runId);
    }

    public void add(SimulationRecord record) {
        recordMapper.insert(record);
    }

    public void updateStatus(Integer id, String status) {
        recordMapper.updateStatus(id, status);
    }

    public void delete(Integer id) {
        recordMapper.delete(id);
    }

    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", recordMapper.count());
        stats.put("completed", recordMapper.countByStatus("completed"));
        stats.put("running", recordMapper.countByStatus("running"));
        stats.put("failed", recordMapper.countByStatus("failed"));
        return stats;
    }
}
