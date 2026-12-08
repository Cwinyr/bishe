
import os
import json
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import Patch
import numpy as np


class LandUseAnalyzer:
    """中国矿业大学南湖校区土地利用分析系统"""
    
    def __init__(self):
        self.data_dir = "landuse_data"
        self.output_dir = "landuse_output"
        self.ensure_dirs()
        
        # 矿大南湖校区大致位置 (徐州)
        self.campus_center = {
            "lat": 34.2143,
            "lon": 117.1443
        }
        
        # 土地利用类型配色方案
        self.landuse_colors = {
            "建设用地": "#D1D7E0",      # 浅蓝灰
            "屋面": "#D485BE",          # 紫色
            "道路": "#999999",          # 灰色
            "绿地": "#5DAA49",          # 绿色
            "水体": "#4DBBD5",          # 蓝色
            "裸地": "#FFE699",          # 浅黄色
            "操场": "#FF9999",          # 红色系
            "林地": "#3D8B37"           # 深绿色
        }
        
        self.setup_campus_data()
    
    def ensure_dirs(self):
        """确保目录存在"""
        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.output_dir, exist_ok=True)
    
    def setup_campus_data(self):
        """设置矿大南湖校区土地利用数据（基于真实校园布局）"""
        
        self.campus_data = {
            "name": "中国矿业大学南湖校区",
            "area": {
                "width": 1200,  # 米
                "height": 900   # 米
            },
            "landuse_zones": [
                # 教学区 - 建设用地/屋面
                {
                    "id": "zone1",
                    "name": "教学主楼群",
                    "type": "建设用地",
                    "x": 100,
                    "y": 550,
                    "width": 300,
                    "height": 150,
                    "sub_zones": [
                        {"type": "屋面", "x": 120, "y": 580, "width": 80, "height": 100},
                        {"type": "屋面", "x": 210, "y": 580, "width": 80, "height": 100},
                        {"type": "屋面", "x": 300, "y": 580, "width": 80, "height": 100}
                    ]
                },
                # 图书馆
                {
                    "id": "zone2",
                    "name": "图书馆",
                    "type": "建设用地",
                    "x": 450,
                    "y": 600,
                    "width": 150,
                    "height": 100,
                    "sub_zones": [
                        {"type": "屋面", "x": 480, "y": 620, "width": 90, "height": 60}
                    ]
                },
                # 学生宿舍区
                {
                    "id": "zone3",
                    "name": "学生宿舍区",
                    "type": "建设用地",
                    "x": 700,
                    "y": 550,
                    "width": 250,
                    "height": 200,
                    "sub_zones": [
                        {"type": "屋面", "x": 720, "y": 570, "width": 60, "height": 80},
                        {"type": "屋面", "x": 790, "y": 570, "width": 60, "height": 80},
                        {"type": "屋面", "x": 860, "y": 570, "width": 60, "height": 80},
                        {"type": "屋面", "x": 720, "y": 670, "width": 60, "height": 60},
                        {"type": "屋面", "x": 790, "y": 670, "width": 60, "height": 60},
                        {"type": "屋面", "x": 860, "y": 670, "width": 60, "height": 60}
                    ]
                },
                # 体育场馆
                {
                    "id": "zone4",
                    "name": "体育场馆",
                    "type": "建设用地",
                    "x": 100,
                    "y": 300,
                    "width": 200,
                    "height": 150,
                    "sub_zones": [
                        {"type": "屋面", "x": 130, "y": 320, "width": 70, "height": 50},
                        {"type": "操场", "x": 150, "y": 400, "width": 100, "height": 50}
                    ]
                },
                # 操场
                {
                    "id": "zone5",
                    "name": "主操场",
                    "type": "操场",
                    "x": 350,
                    "y": 250,
                    "width": 180,
                    "height": 220
                },
                # 道路系统
                {
                    "id": "zone6",
                    "name": "主干道",
                    "type": "道路",
                    "x": 50,
                    "y": 500,
                    "width": 1100,
                    "height": 20
                },
                {
                    "id": "zone7",
                    "name": "主干道",
                    "type": "道路",
                    "x": 400,
                    "y": 50,
                    "width": 20,
                    "height": 800
                },
                # 绿化区域
                {
                    "id": "zone8",
                    "name": "中心绿地",
                    "type": "绿地",
                    "x": 250,
                    "y": 450,
                    "width": 150,
                    "height": 80
                },
                {
                    "id": "zone9",
                    "name": "校园林地",
                    "type": "林地",
                    "x": 550,
                    "y": 350,
                    "width": 120,
                    "height": 150
                },
                {
                    "id": "zone10",
                    "name": "校园绿地",
                    "type": "绿地",
                    "x": 850,
                    "y": 350,
                    "width": 100,
                    "height": 120
                },
                # 水体/湖泊
                {
                    "id": "zone11",
                    "name": "镜湖",
                    "type": "水体",
                    "x": 600,
                    "y": 500,
                    "width": 80,
                    "height": 60
                },
                {
                    "id": "zone12",
                    "name": "景观水系",
                    "type": "水体",
                    "x": 300,
                    "y": 520,
                    "width": 50,
                    "height": 30
                },
                # 实验室/科研区
                {
                    "id": "zone13",
                    "name": "科研楼",
                    "type": "建设用地",
                    "x": 900,
                    "y": 650,
                    "width": 180,
                    "height": 120,
                    "sub_zones": [
                        {"type": "屋面", "x": 930, "y": 680, "width": 120, "height": 60}
                    ]
                },
                # 裸地/待建区
                {
                    "id": "zone14",
                    "name": "预留用地",
                    "type": "裸地",
                    "x": 1000,
                    "y": 200,
                    "width": 150,
                    "height": 100
                }
            ],
            "statistics": {}
        }
        
        self.save_campus_data()
    
    def save_campus_data(self):
        """保存校区数据到JSON"""
        data_path = os.path.join(self.data_dir, "cumt_nanhu_landuse.json")
        with open(data_path, 'w', encoding='utf-8') as f:
            json.dump(self.campus_data, f, ensure_ascii=False, indent=2)
        print(f"校区数据已保存: {data_path}")
    
    def calculate_statistics(self):
        """计算土地利用统计数据"""
        stats = {}
        
        for zone in self.campus_data["landuse_zones"]:
            zone_type = zone["type"]
            area = zone["width"] * zone["height"]
            
            if zone_type not in stats:
                stats[zone_type] = {"area": 0, "count": 0}
            
            stats[zone_type]["area"] += area
            stats[zone_type]["count"] += 1
            
            if "sub_zones" in zone:
                for sub in zone["sub_zones"]:
                    sub_type = sub["type"]
