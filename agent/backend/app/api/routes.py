from flask import Blueprint, jsonify, request
from app.services.pipeline_analyzer import PipelineAnalyzer
from app.services.flood_predictor import FloodPredictor
from app.services.langchain_agent import LangChainAgent
from app.utils.data_fetcher import DataFetcher

api = Blueprint('api', __name__)

analyzer = PipelineAnalyzer()
predictor = FloodPredictor()
langchain_agent = LangChainAgent()
data_fetcher = DataFetcher()

@api.route('/api/agent/analyze/pipeline', methods=['GET'])
def analyze_pipeline():
    """分析管网数据"""
    try:
        nodes, conduits = data_fetcher.get_pipeline_data()
        analysis_result = analyzer.analyze_pipeline(nodes, conduits)
        return jsonify({
            'success': True,
            'data': analysis_result
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@api.route('/api/agent/predict/flood', methods=['POST'])
def predict_flood():
    """预测内涝风险"""
    try:
        data = request.json
        rainfall = data.get('rainfall')
        if rainfall is None:
            return jsonify({
                'success': False,
                'message': '缺少降雨量参数'
            }), 400
        
        nodes, conduits = data_fetcher.get_pipeline_data()
        prediction_result = predictor.predict_flood(rainfall, nodes, conduits)
        return jsonify({
            'success': True,
            'data': prediction_result
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@api.route('/api/agent/optimize/layout', methods=['GET'])
def optimize_layout():
    """优化管网布局"""
    try:
        nodes, conduits = data_fetcher.get_pipeline_data()
        optimization_result = analyzer.optimize_layout(nodes, conduits)
        return jsonify({
            'success': True,
            'data': optimization_result
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@api.route('/api/agent/health', methods=['GET'])
def health_check():
    """健康检查"""
    return jsonify({
        'success': True,
        'message': 'Agent service is running'
    })

@api.route('/api/agent/langchain/query', methods=['POST'])
def langchain_query():
    """LangChain agent查询接口"""
    try:
        data = request.json
        query = data.get('query')
        if not query:
            return jsonify({
                'success': False,
                'message': '缺少查询参数'
            }), 400
        
        result = langchain_agent.run(query)
        return jsonify({
            'success': True,
            'data': result
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500