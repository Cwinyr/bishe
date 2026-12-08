import pandas as pd
import numpy as np

class PipelineAnalyzer:
    def analyze_pipeline(self, nodes, conduits):
        """分析管网数据"""
        try:
            # 计算管网基本统计信息
            total_nodes = len(nodes)
            total_conduits = len(conduits)
            
            print(f"分析开始 - 节点数: {total_nodes}, 管段数: {total_conduits}")
            
            # 计算管道总长度
            total_length = 0
            for conduit in conduits:
                try:
                    length_val = conduit.get('length', 0)
                    if length_val is not None:
                        total_length += float(length_val)
                except (ValueError, TypeError) as e:
                    print(f"管道长度解析错误: {conduit}, 错误: {e}")
                    continue
            
            # 计算节点密度
            # 假设节点坐标在nodes中
            node_coords = []
            for node in nodes:
                try:
                    lon = node.get('longitude')
                    lat = node.get('latitude')
                    if lon is not None and lat is not None:
                        node_coords.append((float(lon), float(lat)))
                except (ValueError, TypeError) as e:
                    print(f"节点坐标解析错误: {node}, 错误: {e}")
                    continue
            
            # 计算平均管道长度
            avg_length = total_length / total_conduits if total_conduits > 0 else 0
            
            # 分析管网拓扑结构
            in_degree = {}
            out_degree = {}
            for node in nodes:
                node_id = str(node.get('id'))
                in_degree[node_id] = 0
                out_degree[node_id] = 0
            
            for conduit in conduits:
                start_node = str(conduit.get('start_node')) if conduit.get('start_node') else None
                end_node = str(conduit.get('end_node')) if conduit.get('end_node') else None
                
                if start_node and start_node in out_degree:
                    out_degree[start_node] += 1
                if end_node and end_node in in_degree:
                    in_degree[end_node] += 1
            
            # 找出关键节点（入度或出度较高的节点）
            critical_nodes = []
            for node_id, degree in {**in_degree, **out_degree}.items():
                if degree > 1:
                    critical_nodes.append(node_id)
            
            # 计算节点密度
            node_density = 0
            if len(node_coords) > 0:
                area = total_area(node_coords)
                if area > 0:
                    node_density = len(node_coords) / area
            
            result = {
                'total_nodes': total_nodes,
                'total_conduits': total_conduits,
                'total_length': round(total_length, 2),
                'average_length': round(avg_length, 2),
                'node_density': node_density,
                'critical_nodes': critical_nodes,
                'topology_analysis': {
                    'in_degree': in_degree,
                    'out_degree': out_degree
                }
            }
            print(f"分析完成: {result}")
            return result
        except Exception as e:
            print(f"管网分析失败: {e}")
            import traceback
            print(traceback.format_exc())
            return {
                'total_nodes': 0,
                'total_conduits': 0,
                'total_length': 0,
                'average_length': 0,
                'node_density': 0,
                'critical_nodes': [],
                'topology_analysis': {
                    'in_degree': {},
                    'out_degree': {}
                }
            }
    
    def optimize_layout(self, nodes, conduits):
        """优化管网布局"""
        # 简单的优化建议
        optimization_suggestions = []
        
        # 检查管道长度异常
        lengths = [float(conduit.get('length', 0)) for conduit in conduits]
        if lengths:
            avg_length = np.mean(lengths)
            std_length = np.std(lengths)
            
            for i, conduit in enumerate(conduits):
                length = float(conduit.get('length', 0))
                if length > avg_length + 2 * std_length:
                    optimization_suggestions.append({
                        'type': 'pipeline_length',
                        'conduit_id': conduit.get('id'),
                        'message': f'管道长度过长，建议分段',
                        'current_length': length,
                        'suggested_length': round(avg_length, 2)
                    })
        
        # 检查节点连接
        node_connections = {node['id']: [] for node in nodes}
        for conduit in conduits:
            if 'start_node' in conduit:
                node_connections[conduit['start_node']].append(conduit.get('id'))
            if 'end_node' in conduit:
                node_connections[conduit['end_node']].append(conduit.get('id'))
        
        for node_id, connections in node_connections.items():
            if len(connections) == 0:
                optimization_suggestions.append({
                    'type': 'isolated_node',
                    'node_id': node_id,
                    'message': '节点未连接到管网，建议检查'
                })
        
        return {
            'suggestions': optimization_suggestions,
            'total_suggestions': len(optimization_suggestions)
        }

def total_area(coords):
    """计算坐标点围成的面积（简化计算）"""
    if len(coords) < 3:
        return 1.0  # 避免除零
    
    # 简单计算边界框面积
    min_lon = min(coord[0] for coord in coords)
    max_lon = max(coord[0] for coord in coords)
    min_lat = min(coord[1] for coord in coords)
    max_lat = max(coord[1] for coord in coords)
    
    # 计算距离（简化为直线距离）
    lon_diff = max_lon - min_lon
    lat_diff = max_lat - min_lat
    
    return lon_diff * lat_diff