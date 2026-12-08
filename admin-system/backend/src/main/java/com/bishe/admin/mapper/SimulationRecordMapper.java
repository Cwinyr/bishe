package com.bishe.admin.mapper;

import com.bishe.admin.entity.SimulationRecord;
import org.apache.ibatis.annotations.Param;
import java.util.List;

public interface SimulationRecordMapper {
    List<SimulationRecord> findAll();
    SimulationRecord findById(@Param("id") Integer id);
    SimulationRecord findByRunId(@Param("runId") String runId);
    int insert(SimulationRecord record);
    int updateStatus(@Param("id") Integer id, @Param("status") String status);
    int delete(@Param("id") Integer id);
    int count();
    int countByStatus(@Param("status") String status);
}
