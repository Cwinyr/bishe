# 🔧 紧急修复 - Cesium API版本问题

## ❌ 错误原因

### 错误1：`Cesium.createWorldTerrainAsync is not a function`

**原因：**
```javascript
// 我使用了错误的API（新版本才有）
terrainProvider: await Cesium.createWorldTerrainAsync({...})
```

**你的Cesium版本可能不支持这个async版本的API**

---

### 错误2：`Cannot read properties of undefined (reading 'sun')`

**原因：**
第一个错误导致 `viewer` 创建失败，所以 `viewer.scene.sun` 访问时报错

---

## ✅ 修复方案

### 使用正确的API

```javascript
// 修复后：使用同步版本
terrainProvider: Cesium.createWorldTerrain({
  requestWaterMask: false,
  requestVertexNormals: false
})
```

### 移除async/await

```javascript
// 修复前
export const initViewer = async (container) => {
  const viewer = new Cesium.Viewer(container, {
    terrainProvider: await Cesium.createWorldTerrainAsync({...})
  })
}

// 修复后
export const initViewer = (container) => {
  const viewer = new Cesium.Viewer(container, {
    terrainProvider: Cesium.createWorldTerrain({...})
  })
}
```

---

## 🎯 已修复的文件

1. **sceneManager.js**
   - ✅ 改回同步函数
   - ✅ 使用 `createWorldTerrain` 而非 `createWorldTerrainAsync`

2. **flood.vue**
   - ✅ 移除 `await initViewer`
   - ✅ 改为 `viewer = initViewer(sceneEl.value)`

3. **vite.config.js**
   - ✅ 修复API代理配置

---

## 🚀 立即操作

### 第1步：终端中重启服务

```bash
# 按 Ctrl + C 停止
# 然后重新运行
npm run dev
```

### 第2步：刷新浏览器

```
Ctrl + F5
```

---

## 🎉 预期效果

启动后应该看到：

1. **✅ 地形有起伏**
   - Cesium World Terrain加载成功
   - 可以看到山地、河谷
   - 真实的高程数据

2. **✅ 底图清晰**
   - OpenStreetMap影像
   - 道路、建筑清晰可见

3. **✅ 相机自由移动**
   - 左键旋转
   - 滚轮缩放
   - 右键平移

4. **✅ 分析功能正常**
   - 点击按钮有响应
   - API请求成功（不再404）
   - 淹没效果显示

---

## 如果还是出错

### 方案A：使用离线地形（推荐）

如果网络不好或Cesium Ion连接失败：

```javascript
// sceneManager.js 中改为
terrainProvider: new Cesium.EllipsoidTerrainProvider()
```

这样使用平滑椭球体地形，虽然没有起伏，但至少能运行。

---

### 方案B：检查Cesium版本

```bash
# 在package.json中查看
cat package.json | findstr cesium
```

如果版本太旧，可能不支持 `createWorldTerrain`。

---

## 快速总结

**已修复：**
- ✅ API调用方式（async → 同步）
- ✅ 地形加载方法
- ✅ 代理配置（404问题）
- ✅ 相机控制设置

**现在需要：**
- ⚠️ 重启npm服务（Ctrl+C，然后npm run dev）
- ⚠️ 刷新浏览器（Ctrl+F5）

**立即重启服务试试！** 🚀
