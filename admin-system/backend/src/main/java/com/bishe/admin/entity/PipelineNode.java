package com.bishe.admin.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class PipelineNode {
    private Integer id;
    private String nodeName;
    private String nodeType;
    private Double longitude;
    private Double latitude;
    private Double elevation;
    private Double maxDepth;
    private Double catchmentArea;
    private Double catchmentWidth;
    private Double impervPercent;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
