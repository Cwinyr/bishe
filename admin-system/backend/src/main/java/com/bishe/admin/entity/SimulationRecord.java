package com.bishe.admin.entity;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SimulationRecord {
    private Integer id;
    private String runId;
    private Integer userId;
    private String simType;
    private Double rainDuration;
    private Double rainIntensity;
    private Double returnPeriod;
    private String status;
    private String resultSummary;
    private String inpPath;
    private String rptPath;
    private String outPath;
    private LocalDateTime startedAt;
    private LocalDateTime finishedAt;
    private LocalDateTime createdAt;

    // 关联字段（非数据库列）
    private String username;
}
