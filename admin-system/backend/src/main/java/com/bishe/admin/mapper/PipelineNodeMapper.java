package com.bishe.admin.mapper;

import com.bishe.admin.entity.PipelineNode;
import org.apache.ibatis.annotations.Param;
import java.util.List;

public interface PipelineNodeMapper {
    List<PipelineNode> findAll();
    PipelineNode findById(@Param("id") Integer id);
    PipelineNode findByName(@Param("nodeName") String nodeName);
    int insert(PipelineNode node);
    int update(PipelineNode node);
    int delete(@Param("id") Integer id);
    int count();
    List<PipelineNode> findNearby(@Param("lng") double lng, @Param("lat") double lat, @Param("radiusMeters") double radiusMeters);
}
