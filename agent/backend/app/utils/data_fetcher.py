import requests
import json
import time

class DataFetcher:
    def __init__(self):
        # 现有系统的API地址
        self.admin_api_url = "http://localhost:8082/admin"
        self.smp_api_url = "http://localhost:8081"
        self.token = None
        # 不立即登录，等调用时再尝试登录
        print("DataFetcher初始化完成，将在需要时登录")
    
    def _login(self):
        """登录管理系统获取token"""
        try:
            login_url = f"{self.admin_api_url}/auth/login"
            login_data = {
                "username": "admin",
                "password": "admin123"
            }
            print(f"正在登录: {login_url}")
            response = requests.post(login_url, json=login_data, timeout=10)
            if response.status_code == 200:
                result = response.json()
                print(f"登录响应: {result}")
                if result.get('code') == 200 and 'data' in result:
                    self.token = result['data'].get('token')
                    print(f"✅ 登录成功，获取到token: {self.token[:30] if self.token else 'None'}...")
                    return True
                else:
                    print(f"❌ 登录失败: {result}")
            else:
                print(f"❌ 登录请求失败: {response.status_code}, {response.text}")
        except Exception as e:
            print(f"❌ 登录异常: {e}")
            import traceback
            print(traceback.format_exc())
        return False
    
    def _ensure_logged_in(self):
        """确保已登录，如果没登录则尝试登录"""
        if not self.token:
            print("Token不存在，尝试登录...")
            return self._login()
        return True
    
    def _get_headers(self):
        """获取请求头，包含token"""
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        return headers
    
    def get_pipeline_data(self):
        """从管理系统获取管网数据"""
        try:
            print("\n" + "="*60)
            print("开始获取管网数据...")
            
            # 确保已登录
            if not self._ensure_logged_in():
                print("❌ 无法登录，使用模拟数据")
                return self._get_mock_data()
            
            headers = self._get_headers()
            
            # 从管理系统API获取节点数据
            print(f"\n📡 正在从 {self.admin_api_url}/pipeline/nodes 获取节点数据...")
            nodes_response = requests.get(f"{self.admin_api_url}/pipeline/nodes", headers=headers, timeout=10)
            print(f"节点API响应状态: {nodes_response.status_code}")
            print(f"节点API完整响应: {nodes_response.text}")
            
            nodes_result = nodes_response.json()
            nodes_data = nodes_result.get('data', []) if nodes_result.get('code') == 200 else []
            print(f"✅ 获取到节点数量: {len(nodes_data)}")
            
            # 从管理系统API获取管段数据
            print(f"\n📡 正在从 {self.admin_api_url}/pipeline/conduits 获取管段数据...")
            conduits_response = requests.get(f"{self.admin_api_url}/pipeline/conduits", headers=headers, timeout=10)
            print(f"管段API响应状态: {conduits_response.status_code}")
            print(f"管段API完整响应: {conduits_response.text}")
            
            conduits_result = conduits_response.json()
            conduits_data = conduits_result.get('data', []) if conduits_result.get('code') == 200 else []
            print(f"✅ 获取到管段数量: {len(conduits_data)}")
            
            # 如果数据为空，使用模拟数据
            if not nodes_data or not conduits_data:
                print("⚠️ API返回空数据，使用模拟数据")
                return self._get_mock_data()
            
            # 转换字段名，适配管理系统的数据结构
            nodes = []
            for node in nodes_data:
                nodes.append({
                    'id': str(node.get('nodeName') or node.get('id')),
                    'name': node.get('nodeName'),
                    'type': node.get('nodeType'),
                    'longitude': node.get('longitude'),
                    'latitude': node.get('latitude')
                })
            
            conduits = []
            for conduit in conduits_data:
                conduits.append({
                    'id': str(conduit.get('conduitName') or conduit.get('id')),
                    'start_node': conduit.get('fromNode'),
                    'end_node': conduit.get('toNode'),
                    'length': conduit.get('length'),
                    'diameter': conduit.get('diameter')
                })
            
            print(f"\n✅ 数据转换完成 - 节点: {len(nodes)}, 管段: {len(conduits)}")
            print("="*60 + "\n")
            return nodes, conduits
        except Exception as e:
            # 如果API调用失败，返回模拟数据
            print(f"\n❌ 获取管网数据失败: {str(e)}")
            import traceback
            print(traceback.format_exc())
            print("⚠️ 使用模拟数据\n")
            return self._get_mock_data()
    
    def get_simulation_data(self):
        """从现有系统获取模拟数据"""
        try:
            # 从管理系统API获取模拟记录
            response = requests.get(f"{self.admin_api_url}/simulations")
            return response.json().get('data', [])
        except Exception as e:
            print(f"获取模拟数据失败: {str(e)}")
            return []
    
    def _get_mock_data(self):
        """返回模拟数据"""
        # 模拟节点数据
        nodes = [
            {"id": "J1", "name": "节点1", "longitude": 117.1365, "latitude": 34.2205, "type": "检查井"},
            {"id": "J2", "name": "节点2", "longitude": 117.1375, "latitude": 34.2205, "type": "检查井"},
            {"id": "J3", "name": "节点3", "longitude": 117.1385, "latitude": 34.2205, "type": "检查井"},
            {"id": "J4", "name": "节点4", "longitude": 117.1395, "latitude": 34.2205, "type": "检查井"},
            {"id": "J5", "name": "节点5", "longitude": 117.1405, "latitude": 34.2205, "type": "检查井"}
        ]
        
        # 模拟管段数据
        conduits = [
            {"id": "C1", "start_node": "J1", "end_node": "J2", "length": 100, "diameter": 500},
            {"id": "C2", "start_node": "J2", "end_node": "J3", "length": 100, "diameter": 500},
            {"id": "C3", "start_node": "J3", "end_node": "J4", "length": 100, "diameter": 500},
            {"id": "C4", "start_node": "J4", "end_node": "J5", "length": 100, "diameter": 500}
        ]
        
        return nodes, conduits