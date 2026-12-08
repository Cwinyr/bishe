#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
从 AutoCAD DWG 文件提取排水管网数据
用于 SWMM 淹没分析模拟

使用方法:
    pip install ezdxf pandas
    python extract_dwg_network.py 排水系统.dwg
"""

import ezdxf
import pandas as pd
import sys
from pathlib import Path


def extract_network(dwg_path):
    """提取管网节点和管道数据"""
    
    print(f"📂 正在读取: {dwg_path}")
    
    try:
        # 读取 DWG 文件
        doc = ezdxf.readfile(dwg_path)
        msp = doc.modelspace()
        
        print(f"✅ 文件读取成功！")
        print(f"🔍 开始提取数据...")
        
        # 存储数据
        nodes = []
        pipes = []
        
        # 1. 提取节点（检查井、雨水口等）
        # 通常是 POINT、INSERT (块)、CIRCLE 等实体
        
        print("\n1️⃣ 提取节点...")
        
        # 提取 POINT 实体
        for entity in msp.query('POINT'):
            nodes.append({
                'type': 'POINT',
                'x': entity.dxf.location.x,
                'y': entity.dxf.location.y,
                'z': entity.dxf.location.z,
                'layer': entity.dxf.layer
            })
        
        # 提取 INSERT 实体（CAD块）
        for entity in msp.query('INSERT'):
            nodes.append({
                'type': 'BLOCK',
                'name': entity.dxf.name,
                'x': entity.dxf.insert.x,
                'y': entity.dxf.insert.y,
                'z': entity.dxf.insert.z,
                'layer': entity.dxf.layer
            })
        
        # 提取 CIRCLE 实体（有时用圆表示井）
        for entity in msp.query('CIRCLE'):
            nodes.append({
                'type': 'CIRCLE',
                'x': entity.dxf.center.x,
                'y': entity.dxf.center.y,
                'z': entity.dxf.center.z,
                'radius': entity.dxf.radius,
                'layer': entity.dxf.layer
            })
        
        print(f"   找到 {len(nodes)} 个节点实体")
        
        # 2. 提取管道线
        print("\n2️⃣ 提取管道...")
        
        # 提取 LINE 实体
        for entity in msp.query('LINE'):
            pipes.append({
                'type': 'LINE',
                'start_x': entity.dxf.start.x,
                'start_y': entity.dxf.start.y,
                'start_z': entity.dxf.start.z,
                'end_x': entity.dxf.end.x,
                'end_y': entity.dxf.end.y,
                'end_z': entity.dxf.end.z,
                'layer': entity.dxf.layer
            })
        
        # 提取 LWPOLYLINE 实体（轻量多段线）
        for entity in msp.query('LWPOLYLINE'):
            points = list(entity.get_points())
            if len(points) >= 2:
                pipes.append({
                    'type': 'LWPOLYLINE',
                    'start_x': points[0][0],
                    'start_y': points[0][1],
                    'start_z': 0,
                    'end_x': points[-1][0],
                    'end_y': points[-1][1],
                    'end_z': 0,
                    'points': len(points),
                    'layer': entity.dxf.layer
                })
        
        # 提取 POLYLINE 实体
        for entity in msp.query('POLYLINE'):
            vertices = list(entity.vertices)
            if len(vertices) >= 2:
                pipes.append({
                    'type': 'POLYLINE',
                    'start_x': vertices[0].dxf.location.x,
                    'start_y': vertices[0].dxf.location.y,
                    'start_z': vertices[0].dxf.location.z,
                    'end_x': vertices[-1].dxf.location.x,
                    'end_y': vertices[-1].dxf.location.y,
                    'end_z': vertices[-1].dxf.location.z,
                    'vertices': len(vertices),
                    'layer': entity.dxf.layer
                })
        
        print(f"   找到 {len(pipes)} 条管道线")
        
        # 3. 转换为 DataFrame
        df_nodes = pd.DataFrame(nodes)
        df_pipes = pd.DataFrame(pipes)
        
        # 4. 保存为 CSV
        output_dir = Path(dwg_path).parent
        nodes_csv = output_dir / 'extracted_nodes.csv'
        pipes_csv = output_dir / 'extracted_pipes.csv'
        
        df_nodes.to_csv(nodes_csv, index=False, encoding='utf-8-sig')
        df_pipes.to_csv(pipes_csv, index=False, encoding='utf-8-sig')
        
        print(f"\n✅ 提取完成！")
        print(f"📄 节点数据: {nodes_csv}")
        print(f"📄 管道数据: {pipes_csv}")
        
        # 5. 显示图层信息
        print("\n📋 图层统计:")
        if len(nodes) > 0:
            print("\n  节点图层:")
            print(df_nodes['layer'].value_counts())
        
        if len(pipes) > 0:
            print("\n  管道图层:")
            print(df_pipes['layer'].value_counts())
        
        # 6. 显示坐标范围（用于检查是否需要转换）
        if len(nodes) > 0:
            print("\n🗺️ 坐标范围:")
            print(f"  X: {df_nodes['x'].min():.2f} ~ {df_nodes['x'].max():.2f}")
            print(f"  Y: {df_nodes['y'].min():.2f} ~ {df_nodes['y'].max():.2f}")
            print(f"  Z: {df_nodes['z'].min():.2f} ~ {df_nodes['z'].max():.2f}")
            
            # 判断坐标系统
            if df_nodes['x'].max() > 1000:
                print("\n⚠️  检测到大坐标值，可能需要坐标转换!")
                print("   (CAD 可能使用投影坐标，需转换为经纬度)")
        
        return df_nodes, df_pipes
        
    except Exception as e:
        print(f"❌ 错误: {e}")
        return None, None


def convert_to_swmm_format(df_nodes, df_pipes):
    """将提取的数据转换为 SWMM 格式"""
    
    print("\n🔄 转换为 SWMM 格式...")
    
    # 创建节点表
    swmm_nodes = []
    for idx, node in df_nodes.iterrows():
        swmm_nodes.append({
            'name': f'J{idx+1}',
            'x': node['x'],
            'y': node['y'],
            'elevation': node.get('z', 50.0),  # 默认高程 50m
            'max_depth': 3.0,  # 默认最大深度 3m
            'type': 'JUNCTION'
        })
    
    # 最后一个节点设为出水口
    if len(swmm_nodes) > 0:
        swmm_nodes[-1]['type'] = 'OUTFALL'
        swmm_nodes[-1]['name'] = 'O1'
    
    # 创建管道表
    swmm_conduits = []
    for idx, pipe in df_pipes.iterrows():
        if idx < len(swmm_nodes) - 1:
            swmm_conduits.append({
                'name': f'C{idx+1}',
                'from_node': f'J{idx+1}',
                'to_node': f'J{idx+2}' if idx < len(swmm_nodes) - 2 else 'O1',
                'length': ((pipe['end_x'] - pipe['start_x'])**2 + 
                          (pipe['end_y'] - pipe['start_y'])**2)**0.5,
                'roughness': 0.013,
                'shape': 'CIRCULAR',
                'geom1': 0.8  # 默认管径 0.8m
            })
    
    df_swmm_nodes = pd.DataFrame(swmm_nodes)
    df_swmm_conduits = pd.DataFrame(swmm_conduits)
    
    # 保存
    df_swmm_nodes.to_csv('swmm_nodes.csv', index=False, encoding='utf-8-sig')
    df_swmm_conduits.to_csv('swmm_conduits.csv', index=False, encoding='utf-8-sig')
    
    print(f"✅ SWMM 格式文件已生成:")
    print(f"   - swmm_nodes.csv ({len(swmm_nodes)} 个节点)")
    print(f"   - swmm_conduits.csv ({len(swmm_conduits)} 条管道)")


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("使用方法: python extract_dwg_network.py <DWG文件路径>")
        print("示例: python extract_dwg_network.py 排水系统.dwg")
        sys.exit(1)
    
    dwg_file = sys.argv[1]
    
    if not Path(dwg_file).exists():
        print(f"❌ 文件不存在: {dwg_file}")
        sys.exit(1)
    
    # 提取数据
    df_nodes, df_pipes = extract_network(dwg_file)
    
    # 转换为 SWMM 格式
    if df_nodes is not None and df_pipes is not None:
        convert_to_swmm_format(df_nodes, df_pipes)
        
        print("\n" + "="*60)
        print("🎉 完成！下一步:")
        print("1. 检查 extracted_nodes.csv 和 extracted_pipes.csv")
        print("2. 根据实际情况修正坐标、高程、管径等参数")
        print("3. 使用 swmm_nodes.csv 和 swmm_conduits.csv 进行模拟")
        print("="*60)
