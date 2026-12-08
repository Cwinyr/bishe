package com.bishe.admin.service;

import com.bishe.admin.entity.PipelineConduit;
import com.bishe.admin.entity.PipelineNode;
import com.bishe.admin.mapper.PipelineConduitMapper;
import com.bishe.admin.mapper.PipelineNodeMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class PipelineService {

    @Autowired
    private PipelineNodeMapper nodeMapper;

    @Autowired
    private PipelineConduitMapper conduitMapper;

    // ---- 节点操作 ----
    public List<PipelineNode> findAllNodes() {
        return nodeMapper.findAll();
    }

    public PipelineNode findNodeById(Integer id) {
        return nodeMapper.findById(id);
    }

    public void addNode(PipelineNode node) {
        nodeMapper.insert(node);
    }

    public void updateNode(PipelineNode node) {
        nodeMapper.update(node);
    }

    public void deleteNode(Integer id) {
        nodeMapper.delete(id);
    }

    public List<PipelineNode> findNearbyNodes(double lng, double lat, double radiusMeters) {
        return nodeMapper.findNearby(lng, lat, radiusMeters);
    }

    // ---- 管段操作 ----
    public List<PipelineConduit> findAllConduits() {
        return conduitMapper.findAll();
    }

    public PipelineConduit findConduitById(Integer id) {
        return conduitMapper.findById(id);
    }

    public void addConduit(PipelineConduit conduit) {
        conduitMapper.insert(conduit);
    }

    public void updateConduit(PipelineConduit conduit) {
        conduitMapper.update(conduit);
    }

    public void deleteConduit(Integer id) {
        conduitMapper.delete(id);
    }

    // ---- 统计 ----
    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("nodeCount", nodeMapper.count());
        stats.put("conduitCount", conduitMapper.count());
        stats.put("totalLength", conduitMapper.totalLength());
        return stats;
    }
}
