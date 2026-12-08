package com.example.smp.mapper;

import com.example.smp.entity.Pipeline;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface PipelineMapper {
    void insert(Pipeline pipeline);
    Pipeline findById(Integer id);
    List<Pipeline> findAll();
    void update(Pipeline pipeline);
    void delete(Integer id);
}