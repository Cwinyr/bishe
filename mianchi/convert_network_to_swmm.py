#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
将CSV格式的管网数据转换为SWMM可以使用的格式
用于矿大南湖校区淹没分析系统

使用方法：
    python convert_network_to_swmm.py
"""

import csv
import json
from datetime import datetime


def load_network_csv():
    """Load network data from CSV files"""
    print("Loading network data...")
    
    # 读取节点数据
    nodes = []
    with open('管网数据模板.csv', 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            nodes.append({
                'name': row['name'],
                'type': row['type'],
                'x': float(row['x']),
                'y': float(row['y']),
                'elevation': float(row['elevation']),
                'maxDepth': float(row['max_depth']),
                'area': float(row['area']),
                'width': float(row['width']),
                'imperv': float(row['imperv'])
            })
    
    # 读取管道数据
    conduits = []
    with open('管网管道模板.csv', 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            conduits.append({
                'name': row['name'],
                'fromNode': row['from_node'],
                'toNode': row['to_node'],
                'length': float(row['length']),
                'shape': row['shape'],
                'diameter': float(row['diameter']),
                'roughness': float(row['roughness'])
            })
    
    print(f"Loaded: {len(nodes)} nodes, {len(conduits)} conduits")
    return {'nodes': nodes, 'conduits': conduits}


def generate_swmm_inp(network_data, rainfall_data, output_path='network.inp'):
    """Generate SWMM INP file"""
    print(f"\nGenerating SWMM input file...")
    
    nodes = network_data['nodes']
    conduits = network_data['conduits']
    
    inp_content = []
    
    # [TITLE]
    inp_content.append('[TITLE]')
    inp_content.append('CUMT Drainage System Flood Analysis')
    inp_content.append('Generated: ' + datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
    inp_content.append('')
    
    # [OPTIONS]
    inp_content.append('[OPTIONS]')
    inp_content.append('FLOW_UNITS           LPS')
    inp_content.append('INFILTRATION         HORTON')
    inp_content.append('FLOW_ROUTING         DYNWAVE')
    inp_content.append('START_DATE           01/01/2024')
    inp_content.append('START_TIME           00:00:00')
    inp_content.append('REPORT_START_DATE    01/01/2024')
    inp_content.append('REPORT_START_TIME    00:00:00')
    inp_content.append('END_DATE             01/01/2024')
    inp_content.append('END_TIME             06:00:00')
    inp_content.append('SWEEP_START          01/01')
    inp_content.append('SWEEP_END            12/31')
    inp_content.append('DRY_DAYS             0')
    inp_content.append('REPORT_STEP          00:05:00')
    inp_content.append('WET_STEP             00:05:00')
    inp_content.append('DRY_STEP             01:00:00')
    inp_content.append('ROUTING_STEP         0:00:30')
    inp_content.append('ALLOW_PONDING        YES')
    inp_content.append('INERTIAL_DAMPING     PARTIAL')
    inp_content.append('VARIABLE_STEP        0.75')
    inp_content.append('LENGTHENING_STEP     0')
    inp_content.append('MIN_SURFAREA         1.14')
    inp_content.append('NORMAL_FLOW_LIMITED  BOTH')
    inp_content.append('SKIP_STEADY_STATE    NO')
    inp_content.append('FORCE_MAIN_EQUATION  H-W')
    inp_content.append('LINK_OFFSETS         DEPTH')
    inp_content.append('MIN_SLOPE            0')
    inp_content.append('')
    
    # [RAINGAGES]
    inp_content.append('[RAINGAGES]')
    inp_content.append(';;Name           Format    Interval SCF      Source')
    inp_content.append('RG1              INTENSITY 0:05     1.0      TIMESERIES TS1')
    inp_content.append('')
    
    # [SUBCATCHMENTS]
    inp_content.append('[SUBCATCHMENTS]')
    inp_content.append(';;Name           RainGage         Outlet           Area     Width    Slope    Imperv   N-Imperv N-Perv   S-Imperv S-Perv   PctZero  RouteTo')
    for node in nodes:
        if node['type'] == 'JUNCTION' and node['area'] > 0:
            inp_content.append(f"S{node['name'][1:]}           RG1              {node['name']}           {node['area']:.2f}    {node['width']:.1f}   0.01     {node['imperv']:.1f}      0.015    0.1      1.6      4.0      25       OUTLET")
    inp_content.append('')
    
    # [SUBAREAS]
    inp_content.append('[SUBAREAS]')
    inp_content.append(';;Subcatchment   N-Imperv   N-Perv     S-Imperv   S-Perv     PctZero    RouteTo    PctRouted')
    for node in nodes:
        if node['type'] == 'JUNCTION' and node['area'] > 0:
            inp_content.append(f"S{node['name'][1:]}           0.015      0.1        1.6        4.0        25         OUTLET")
    inp_content.append('')
    
    # [INFILTRATION]
    inp_content.append('[INFILTRATION]')
    inp_content.append(';;Subcatchment   MaxRate    MinRate    Decay      DryTime    MaxInfil')
    for node in nodes:
        if node['type'] == 'JUNCTION' and node['area'] > 0:
            inp_content.append(f"S{node['name'][1:]}           76.2       3.81       4          7          0")
    inp_content.append('')
    
    # [JUNCTIONS]
    inp_content.append('[JUNCTIONS]')
    inp_content.append(';;Name           Elevation  MaxDepth   InitDepth  SurDepth   Aponded')
    for node in nodes:
        if node['type'] == 'JUNCTION':
            inp_content.append(f"{node['name']}              {node['elevation']:.2f}       {node['maxDepth']:.2f}       0          0          0")
    inp_content.append('')
    
    # [OUTFALLS]
    inp_content.append('[OUTFALLS]')
    inp_content.append(';;Name           Elevation  Type       Stage Data       Gated')
    for node in nodes:
        if node['type'] == 'OUTFALL':
            inp_content.append(f"{node['name']}              {node['elevation']:.2f}       FREE       NO")
    inp_content.append('')
    
    # [CONDUITS]
    inp_content.append('[CONDUITS]')
    inp_content.append(';;Name           From Node        To Node          Length     Roughness  InOffset   OutOffset  InitFlow   MaxFlow')
    for conduit in conduits:
        inp_content.append(f"{conduit['name']}              {conduit['fromNode']}           {conduit['toNode']}           {conduit['length']:.2f}       {conduit['roughness']:.4f}       0          0          0          0")
    inp_content.append('')
    
    # [XSECTIONS]
    inp_content.append('[XSECTIONS]')
    inp_content.append(';;Link           Shape        Geom1            Geom2      Geom3      Geom4      Barrels')
    for conduit in conduits:
        inp_content.append(f"{conduit['name']}              {conduit['shape']}     {conduit['diameter']:.2f}             0          0          0          1")
    inp_content.append('')
    
    # [TIMESERIES] - 降雨数据
    inp_content.append('[TIMESERIES]')
    inp_content.append(';;Name           Date       Time       Value')
    if rainfall_data:
        for rain in rainfall_data:
            inp_content.append(f"TS1                         {rain['time']}    {rain['intensity'] * 60:.4f}")
    else:
        # 默认降雨
        inp_content.append('TS1                         00:00      0.0')
        inp_content.append('TS1                         00:30      2.0')
        inp_content.append('TS1                         01:00      4.0')
        inp_content.append('TS1                         01:30      3.0')
        inp_content.append('TS1                         02:00      1.0')
        inp_content.append('TS1                         03:00      0.0')
    inp_content.append('')
    
    # [REPORT]
    inp_content.append('[REPORT]')
    inp_content.append('INPUT      YES')
    inp_content.append('CONTROLS   YES')
    inp_content.append('SUBCATCHMENTS ALL')
    inp_content.append('NODES ALL')
    inp_content.append('LINKS ALL')
    inp_content.append('')
    
    # [COORDINATES]
    inp_content.append('[COORDINATES]')
    inp_content.append(';;Node           X-Coord            Y-Coord')
    for node in nodes:
        inp_content.append(f"{node['name']}              {node['x']:.6f}         {node['y']:.6f}")
    inp_content.append('')
    
    # 写入文件
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(inp_content))
    
    print(f"INP file generated: {output_path}")
    return output_path


def export_to_json(network_data, output_path='network.json'):
    """Export to JSON format (for frontend)"""
    print(f"\nExporting JSON format...")
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(network_data, f, ensure_ascii=False, indent=2)
    
    print(f"JSON file generated: {output_path}")
    return output_path


if __name__ == '__main__':
    print("="*60)
    print("Network Data Conversion Tool")
    print("="*60)
    
    # 加载数据
    network = load_network_csv()
    
    # 生成SWMM INP文件
    generate_swmm_inp(network, None)
    
    # 导出JSON
    export_to_json(network)
    
    print("\n" + "="*60)
    print("Conversion completed!")
    print("Generated files:")
    print("   - network.inp (SWMM input file)")
    print("   - network.json (Frontend visualization file)")
    print("="*60)
