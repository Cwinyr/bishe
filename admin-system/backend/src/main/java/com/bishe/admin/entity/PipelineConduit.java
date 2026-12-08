package com.bishe.admin.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class PipelineConduit {
    private Integer id;
    private String conduitName;
    private String fromNode;
    private String toNode;
    private Double length;
    private Double diameter;
    private Double roughness;
    private Double slope;
    private String material;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
