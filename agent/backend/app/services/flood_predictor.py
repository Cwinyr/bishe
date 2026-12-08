import numpy as np
from sklearn.linear_model import LinearRegression

class FloodPredictor:
    def __init__(self):
        # 初始化预测模型
        self.model = LinearRegression()
        # 模拟训练数据
        self._train_model()
    
    def _train_model(self):
        """训练简单的内涝预测模型"""
        # 模拟训练数据
        # 特征：降雨量、管道总长度、节点数量
        X_train = np.array([
            [10, 1000, 20],  # 10mm降雨，1000m管道，20个节点
            [25, 1000, 20],  # 25mm降雨
            [50, 1000, 20],  # 50mm降雨
            [100, 1000, 20], # 100mm降雨
            [10, 1500, 30],  # 10mm降雨，1500m管道，30个节点
            [25, 1500, 30],  # 25mm降雨
            [50, 1500, 30],  # 50mm降雨
            [100, 1500, 30], # 100mm降雨
        ])
        # 标签：内涝风险等级（0-10）
        y_train = np.array([1, 3, 6, 9, 2, 4, 7, 10])
        
        # 训练模型
        self.model.fit(X_train, y_train)
    
    def predict_flood(self, rainfall, nodes, conduits):
        """预测内涝风险"""
        # 计算管网特征
        total_length = sum(float(conduit.get('length', 0)) for conduit in conduits)
        total_nodes = len(nodes)
        
        # 准备输入特征
        features = np.array([[rainfall, total_length, total_nodes]])
        
        # 预测风险等级
        risk_score = self.model.predict(features)[0]
        risk_score = max(0, min(10, risk_score))  # 限制在0-10之间
        
        # 计算可能的淹没区域
        # 简化计算：降雨量越大，淹没区域越大
        estimated_flood_area = rainfall * 0.5  # 简化模型
        
        # 风险等级评估
        risk_level = self._get_risk_level(risk_score)
        
        return {
            'risk_score': round(float(risk_score), 2),
            'risk_level': risk_level,
            'estimated_flood_area': round(estimated_flood_area, 2),
            'suggestions': self._get_suggestions(risk_level),
            'factors': {
                'rainfall': rainfall,
                'total_length': round(total_length, 2),
                'total_nodes': total_nodes
            }
        }
    
    def _get_risk_level(self, score):
        """根据分数获取风险等级"""
        if score < 3:
            return '低风险'
        elif score < 6:
            return '中等风险'
        elif score < 8:
            return '高风险'
        else:
            return '极高风险'
    
    def _get_suggestions(self, risk_level):
        """根据风险等级提供建议"""
        suggestions = {
            '低风险': ['正常监控管网运行状态', '保持排水系统畅通'],
            '中等风险': ['加强巡查', '准备应急排水设备', '关注天气预报'],
            '高风险': ['启动应急响应', '疏散低洼地区人员', '关闭部分交通'],
            '极高风险': ['全面启动应急机制', '疏散危险区域人员', '协调多部门救援']
        }
        return suggestions.get(risk_level, [])