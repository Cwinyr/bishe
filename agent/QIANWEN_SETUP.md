# 千问模型配置指南

## 📋 当前状态

✅ **Agent后端已启动** - 端口: 8083  
✅ **Agent前端已启动** - 端口: 3001  
⚠️ **当前使用简化版本** - 需要配置API密钥启用完整功能

---

## 🔧 配置步骤

### 1. 获取千问API密钥

1. 访问阿里云百炼平台: https://bailian.console.aliyun.com/
2. 注册/登录账号
3. 创建API Key
4. 复制你的API Key (格式: `sk-xxxxx...`)

### 2. 配置API密钥

编辑文件: `agent/backend/.env`

将:
```env
DASHSCOPE_API_KEY=your_api_key_here
```

替换为你的真实API Key:
```env
DASHSCOPE_API_KEY=sk-xxxxx...
```

### 3. 重启Agent后端

保存`.env`文件后，重启Agent后端服务即可自动加载完整功能。

---

## 📁 项目说明

### 技术栈
- **后端**: Python + Flask + LangChain
- **大模型**: 阿里云千问 (Qwen)
- **前端**: Vue3 + Ant Design Vue

### 功能特性
1. **管网分析** - 分析节点、管道、拓扑结构
2. **内涝预测** - 根据降雨量预测风险
3. **布局优化** - 提供管网优化建议
4. **智能对话** - 基于LangChain的自然语言交互

### 与其他系统的关联
- ✅ 已配置与管理系统(8082)的数据集成
- ✅ 自动从管理系统获取真实管网数据
- ✅ 如果获取失败，自动回退到模拟数据

---

## 🎯 使用方法

1. 访问 Agent前端: http://localhost:3001
2. 进入"智能对话"页面
3. 发送自然语言查询:
   - "分析管网"
   - "预测50mm降雨的内涝风险"
   - "优化布局"
   - "帮我看看这个管网有什么问题"

---

## 🔄 可选配置

在 `.env` 文件中还可以调整:
- `QIANWEN_MODEL`: 模型名称 (默认: `qwen-turbo`, 可选: `qwen-plus`, `qwen-max`)
- `QIANWEN_TEMPERATURE`: 温度参数 (0-1, 默认: 0.7)

---

## 📞 支持

如有问题，请检查终端日志或联系技术支持。
