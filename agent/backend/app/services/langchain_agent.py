import os
from dotenv import load_dotenv
from langchain.agents import AgentType, initialize_agent, Tool
from langchain.memory import ConversationBufferMemory
from langchain_community.llms import Tongyi
from app.services.pipeline_analyzer import PipelineAnalyzer
from app.services.flood_predictor import FloodPredictor
from app.utils.data_fetcher import DataFetcher

load_dotenv()

class LangChainAgent:
    def __init__(self):
        # 初始化分析器和预测器
        self.analyzer = PipelineAnalyzer()
        self.predictor = FloodPredictor()
        self.data_fetcher = DataFetcher()
        
        # 初始化千问模型
        self.api_key = os.getenv("DASHSCOPE_API_KEY", "")
        self.model_name = os.getenv("QIANWEN_MODEL", "qwen-turbo")
        self.temperature = float(os.getenv("QIANWEN_TEMPERATURE", "0.7"))
        
        # 创建工具
        self.tools = [
            Tool(
                name="AnalyzePipeline",
                func=self._analyze_pipeline,
                description="分析管网数据，包括节点数量、管道长度、拓扑结构等。输入:任意字符串触发分析"
            ),
            Tool(
                name="PredictFlood",
                func=self._predict_flood,
                description="根据降雨量预测内涝风险。输入:降雨量数值(单位:毫米)，如'50'"
            ),
            Tool(
                name="OptimizeLayout",
                func=self._optimize_layout,
                description="优化管网布局，提供改进建议。输入:任意字符串触发优化"
            )
        ]
        
        # 初始化记忆
        self.memory = ConversationBufferMemory(
            memory_key="chat_history",
            return_messages=True
        )
        
        # 初始化agent
        self._init_agent()
    
    def _init_agent(self):
        """初始化LangChain Agent"""
        if not self.api_key or self.api_key == "your_api_key_here":
            print("警告:未配置DASHSCOPE_API_KEY，将使用简化版本")
            self.agent = None
            return
        
        try:
            llm = Tongyi(
                model=self.model_name,
                dashscope_api_key=self.api_key,
                temperature=self.temperature
            )
            
            self.agent = initialize_agent(
                tools=self.tools,
                llm=llm,
                agent=AgentType.CHAT_CONVERSATIONAL_REACT_DESCRIPTION,
                memory=self.memory,
                verbose=True,
                max_iterations=3
            )
        except Exception as e:
            print(f"初始化LangChain Agent失败: {e}")
            self.agent = None
    
    def _analyze_pipeline(self, _):
        """分析管网数据工具"""
        try:
            nodes, conduits = self.data_fetcher.get_pipeline_data()
            result = self.analyzer.analyze_pipeline(nodes, conduits)
            return self._format_analysis_result(result)
        except Exception as e:
            return f"分析失败: {str(e)}"
    
    def _predict_flood(self, rainfall_str):
        """预测内涝风险工具"""
        try:
            # 提取数字
            import re
            match = re.search(r'(\d+\.?\d*)', rainfall_str)
            if not match:
                return "请提供有效的降雨量数值，例如:50"
            
            rainfall = float(match.group(1))
            nodes, conduits = self.data_fetcher.get_pipeline_data()
            result = self.predictor.predict_flood(rainfall, nodes, conduits)
            return self._format_prediction_result(result, rainfall)
        except Exception as e:
            return f"预测失败: {str(e)}"
    
    def _optimize_layout(self, _):
        """优化管网布局工具"""
        try:
            nodes, conduits = self.data_fetcher.get_pipeline_data()
            result = self.analyzer.optimize_layout(nodes, conduits)
            return self._format_optimization_result(result)
        except Exception as e:
            return f"优化分析失败: {str(e)}"
    
    def _format_analysis_result(self, result):
        """格式化分析结果"""
        output = "【管网分析报告】\n\n"
        output += f"📊 节点总数: {result.get('total_nodes', 0)}\n"
        output += f"🔧 管道总数: {result.get('total_conduits', 0)}\n"
        output += f"📏 管道总长: {result.get('total_length', 0)}米\n"
        output += f"📐 平均管长: {result.get('average_length', 0)}米\n\n"
        
        if result.get('critical_nodes'):
            output += "⚠️ 关键节点:\n"
            for node in result['critical_nodes']:
                output += f"   • {node}\n"
        
        return output
    
    def _format_prediction_result(self, result, rainfall):
        """格式化预测结果"""
        output = f"【内涝预测报告 - 降雨{rainfall}mm】\n\n"
        output += f"🎯 风险评分: {result.get('risk_score', 0)}/10\n"
        output += f"🚨 风险等级: {result.get('risk_level', '未知')}\n"
        output += f"🌊 预计淹没面积: {result.get('estimated_flood_area', 0)}㎡\n\n"
        
        suggestions = result.get('suggestions', [])
        if suggestions:
            output += "💡 应对建议:\n"
            for i, suggestion in enumerate(suggestions, 1):
                output += f"{i}. {suggestion}\n"
        
        return output
    
    def _format_optimization_result(self, result):
        """格式化优化结果"""
        output = "【管网优化建议】\n\n"
        suggestions = result.get('suggestions', [])
        
        if not suggestions:
            output += "✅ 当前管网布局良好，无需优化！"
            return output
        
        output += f"共发现 {len(suggestions)} 条优化建议:\n\n"
        for i, suggestion in enumerate(suggestions, 1):
            output += f"{i}. {suggestion.get('message', '')}\n"
            if 'current_length' in suggestion:
                output += f"   当前长度: {suggestion['current_length']}m "
                output += f"→ 建议: {suggestion['suggested_length']}m\n"
        
        return output
    
    def run(self, query):
        """运行agent处理查询"""
        if self.agent is None:
            return self._run_simplified(query)
        
        try:
            response = self.agent.run(query)
            return response
        except Exception as e:
            return f"处理时出错: {str(e)}\n\n(可尝试使用简化版本)"
    
    def _run_simplified(self, query):
        """简化版处理（无大模型时）"""
        query_lower = query.lower()
        
        if "分析" in query_lower or "管网" in query_lower:
            return self._analyze_pipeline("")
        
        elif "预测" in query_lower or "内涝" in query_lower or "降雨" in query_lower:
            return self._predict_flood(query)
        
        elif "优化" in query_lower or "布局" in query_lower:
            return self._optimize_layout("")
        
        else:
            return """我是智能管网分析助手，我可以帮你：

1️⃣ 分析管网数据 - 问:分析管网
2️⃣ 预测内涝风险 - 问:预测50mm降雨的内涝
3️⃣ 优化管网布局 - 问:优化布局

请选择你需要的功能！"""
