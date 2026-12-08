package com.bishe.admin.mapper;

import com.bishe.admin.entity.PipelineConduit;
import org.apache.ibatis.annotations.Param;
import java.util.List;

public interface PipelineConduitMapper {
    List<PipelineConduit> findAll();
    PipelineConduit findById(@Param("id") Integer id);
    PipelineConduit findByName(@Param("conduitName") String conduitName);
    int insert(PipelineConduit conduit);
    int update(PipelineConduit conduit);
    int delete(@Param("id") Integer id);
    int count();
    Double totalLength();
}
