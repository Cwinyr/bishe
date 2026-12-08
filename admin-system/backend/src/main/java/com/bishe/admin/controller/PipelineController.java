package com.bishe.admin.controller;

import com.bishe.admin.dto.ApiResult;
import com.bishe.admin.entity.PipelineConduit;
import com.bishe.admin.entity.PipelineNode;
import com.bishe.admin.service.PipelineService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin/pipeline")
public class PipelineController {

    @Autowired
    private PipelineService pipelineService;

    // ---- 节点 ----
    @GetMapping("/nodes")
    public ApiResult<List<PipelineNode>> listNodes() {
        return ApiResult.success(pipelineService.findAllNodes());
    }

    @GetMapping("/nodes/{id}")
    public ApiResult<PipelineNode> getNode(@PathVariable Integer id) {
        return ApiResult.success(pipelineService.findNodeById(id));
    }

    @PostMapping("/nodes")
    public ApiResult<Void> addNode(@RequestBody PipelineNode node) {
        pipelineService.addNode(node);
        return ApiResult.success();
    }

    @PutMapping("/nodes/{id}")
    public ApiResult<Void> updateNode(@PathVariable Integer id, @RequestBody PipelineNode node) {
        node.setId(id);
        pipelineService.updateNode(node);
        return ApiResult.success();
    }

    @DeleteMapping("/nodes/{id}")
    public ApiResult<Void> deleteNode(@PathVariable Integer id) {
        pipelineService.deleteNode(id);
        return ApiResult.success();
    }

    @GetMapping("/nodes/nearby")
    public ApiResult<List<PipelineNode>> nearbyNodes(
            @RequestParam double lng, @RequestParam double lat,
            @RequestParam(defaultValue = "500") double radius) {
        return ApiResult.success(pipelineService.findNearbyNodes(lng, lat, radius));
    }

    // ---- 管段 ----
    @GetMapping("/conduits")
    public ApiResult<List<PipelineConduit>> listConduits() {
        return ApiResult.success(pipelineService.findAllConduits());
    }

    @GetMapping("/conduits/{id}")
    public ApiResult<PipelineConduit> getConduit(@PathVariable Integer id) {
        return ApiResult.success(pipelineService.findConduitById(id));
    }

    @PostMapping("/conduits")
    public ApiResult<Void> addConduit(@RequestBody PipelineConduit conduit) {
        pipelineService.addConduit(conduit);
        return ApiResult.success();
    }

    @PutMapping("/conduits/{id}")
    public ApiResult<Void> updateConduit(@PathVariable Integer id, @RequestBody PipelineConduit conduit) {
        conduit.setId(id);
        pipelineService.updateConduit(conduit);
        return ApiResult.success();
    }

    @DeleteMapping("/conduits/{id}")
    public ApiResult<Void> deleteConduit(@PathVariable Integer id) {
        pipelineService.deleteConduit(id);
        return ApiResult.success();
    }

    // ---- 统计 ----
    @GetMapping("/stats")
    public ApiResult<Map<String, Object>> getStats() {
        return ApiResult.success(pipelineService.getStats());
    }
}
