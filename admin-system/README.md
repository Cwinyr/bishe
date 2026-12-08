# 城市内涝模拟分析系统 - 后台管理系统

## 一、整体架构说明

```
bishe/
├── mianchi/                    （原有项目 - 几乎不动）
│   ├── mianchi/                （三维前端，端口 8089）
│   │   ├── src/views/Login.vue     ← 新增：登录页面
│   │   ├── src/utils/auth.js       ← 新增：认证工具
│   │   └── src/router/index.js     ← 微调：+登录路由+守卫
│   ├── s-m-p/                  （原有后端，端口 8081 - 完全不动）
│   └── static-server-master/   （静态服务，端口 8888 - 完全不动）
│
└── admin-system/               （全新管理系统 - 完全独立）
    ├── sql/init.sql            （数据库初始化脚本）
    ├── backend/                （管理后端，端口 8082）
    └── frontend/               （管理前端，端口 3000）
```

### 端口分配

| 服务 | 端口 | 说明 |
|------|------|------|
| 三维前端 | 8089 | 原有 Vue 项目（不变） |
| 原有后端 | 8081 | Spring Boot SWMM 服务（不变） |
| 静态服务 | 8888 | 3D 模型文件服务（不变） |
| **管理后端** | **8082** | **新增：Spring Boot + PostgreSQL** |
| **管理前端** | **3000** | **新增：Vue 3 管理界面** |
| PostgreSQL | 5432 | 新增：数据库 |

---

## 二、部署流程（按顺序操作）

### 第1步：安装 PostgreSQL + PostGIS

1. **下载 PostgreSQL**
   - 访问 https://www.postgresql.org/download/windows/
   - 下载 PostgreSQL 15 或 16（推荐 16）
   - 安装时记住设置的密码（默认用户名: postgres）
   - 安装时勾选 **Stack Builder**

2. **安装 PostGIS 扩展**
   - 安装 PostgreSQL 完成后，Stack Builder 会自动弹出
   - 选择你安装的 PostgreSQL 版本
   - 在 "Spatial Extensions" 中勾选 **PostGIS**
   - 按提示完成安装

3. **验证安装**
   ```bash
   # 打开命令行，登录 PostgreSQL
   psql -U postgres
   
   # 查看版本
   SELECT version();
   SELECT postgis_full_version();  -- 安装 PostGIS 后才能用
   ```

### 第2步：初始化数据库

```bash
# 方法一：命令行
psql -U postgres

# 创建数据库
CREATE DATABASE flood_analysis ENCODING 'UTF8';

# 连接到新数据库
\c flood_analysis

# 执行初始化脚本
\i 'C:/Users/Administrator/Desktop/bishe/admin-system/sql/init.sql'

# 验证
\dt          -- 查看所有表
SELECT * FROM sys_user;  -- 查看默认用户
SELECT * FROM pipeline_node;  -- 查看管网数据
```

```bash
# 方法二：一行命令
psql -U postgres -c "CREATE DATABASE flood_analysis ENCODING 'UTF8';"
psql -U postgres -d flood_analysis -f "C:/Users/Administrator/Desktop/bishe/admin-system/sql/init.sql"
```

> **注意**：如果你的 PostgreSQL 密码不是 `123456`，需要修改 `admin-system/backend/src/main/resources/application.yml` 中的 `password` 字段。

### 第3步：启动管理后端

```bash
cd C:\Users\Administrator\Desktop\bishe\admin-system\backend

# 使用 Maven 编译并运行
mvnw.cmd spring-boot:run

# 或者如果你安装了全局 Maven
mvn spring-boot:run
```

> 首次运行会下载依赖，可能需要几分钟。启动成功后会显示 `Started AdminApplication` 和端口 8082。

**如何验证**：浏览器访问 `http://localhost:8082/admin/auth/login`，发送 POST 请求测试登录。

### 第4步：启动管理前端

```bash
cd C:\Users\Administrator\Desktop\bishe\admin-system\frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

> 访问 `http://localhost:3000`，即可看到管理系统登录页面。
> 默认账号: `admin` / `admin123`

### 第5步：启动原有项目

原有项目的启动方式完全不变：

```bash
# 启动前端
cd C:\Users\Administrator\Desktop\bishe\mianchi\mianchi
npm run dev

# 启动原有后端
cd C:\Users\Administrator\Desktop\bishe\mianchi\s-m-p
mvnw.cmd spring-boot:run

# 启动静态服务
cd C:\Users\Administrator\Desktop\bishe\mianchi\static-server-master
node server.js  # 或其原有启动方式
```

> 现在访问 `http://localhost:8089`，会先看到登录页面。
> 登录成功后进入原来的三维系统，功能完全不变。

---

## 三、登录流程详解

### 用户访问三维系统 (localhost:8089)

```
用户打开浏览器 → http://localhost:8089
    ↓
Vue Router 导航守卫检查 localStorage 中是否有 token
    ↓
没有 token → 跳转到 /login 登录页面
    ↓
用户输入 用户名 + 密码 → 点击"登录"
    ↓
前端发送 POST /admin/auth/login 请求
    ↓
Vite 代理转发到 → http://localhost:8082/admin/auth/login
    ↓
管理后端验证用户名密码（查询 PostgreSQL 的 sys_user 表）
    ↓
验证成功 → 生成 JWT 令牌 → 返回 {token, username, role}
    ↓
前端存储 token 到 localStorage → 跳转到首页 /
    ↓
正常使用三维系统（Header、Menu 正常显示）
```

### 管理员访问后台管理 (localhost:3000)

```
管理员打开 → http://localhost:3000
    ↓
同样检查 token → 没有则跳转登录
    ↓
登录后进入管理系统 → 可以管理管网数据、用户、模拟记录
```

---

## 四、数据库设计说明

### 表结构概览

| 表名 | 说明 | 字段数 |
|------|------|--------|
| `sys_user` | 系统用户 | 11 |
| `pipeline_node` | 管网节点（含 PostGIS 空间点） | 13 |
| `pipeline_conduit` | 管网管段（含 PostGIS 空间线段） | 12 |
| `simulation_record` | SWMM 模拟记录 | 14 |
| `flood_event` | 内涝事件（含 PostGIS 淹没区域） | 9 |
| `sys_log` | 操作日志 | 7 |

### 与现有项目的关联

现有项目中 `networkData.js` 的管网数据已同步到数据库：
- `networkData.js` 中的 16 个节点 → `pipeline_node` 表（J1~J15 + O1）
- `networkData.js` 中的 15 条管道 → `pipeline_conduit` 表（C1~C15）

管理系统可以对这些数据进行 CRUD 操作，修改后也可以通过 API 获取最新数据。

---

## 五、PostGIS 使用说明

### 什么是 PostGIS？

PostGIS 是 PostgreSQL 的空间数据库扩展，允许在数据库中存储和查询地理信息（点、线、面等空间几何体）。

### 本项目中的应用

1. **管网节点** → 存储为 `GEOMETRY(Point, 4326)` 空间点
   - SRID 4326 = WGS84 坐标系（与 Cesium 和 GPS 一致）

2. **管网管段** → 存储为 `GEOMETRY(LineString, 4326)` 空间线段

3. **淹没区域** → 存储为 `GEOMETRY(Polygon, 4326)` 空间多边形

### 常用 PostGIS 函数

```sql
-- 创建空间点（经度, 纬度）
ST_SetSRID(ST_MakePoint(117.1365, 34.2205), 4326)

-- 创建空间线段（从点A到点B）
ST_MakeLine(点A的geom, 点B的geom)

-- 计算两点距离（米）
ST_Distance(a.geom::geography, b.geom::geography)

-- 查询某坐标 500米 范围内的节点
SELECT * FROM pipeline_node
WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(117.14, 34.22), 4326)::geography, 500);

-- 计算管道总长度（米）
SELECT SUM(ST_Length(geom::geography)) FROM pipeline_conduit;

-- 判断点是否在某个区域内
ST_Contains(区域geom, 点geom)

-- 创建缓冲区（如某节点周围100米的圆形区域）
ST_Buffer(geom::geography, 100)
```

### 空间索引

```sql
-- 自动创建的 GIST 索引（已在 init.sql 中）
CREATE INDEX idx_pipeline_node_geom ON pipeline_node USING GIST (geom);
```

GIST 索引是 PostGIS 推荐的空间索引类型，可以大幅加速空间查询。

---

## 六、API 接口列表

### 认证接口（不需要 token）

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/admin/auth/login` | 用户登录 |
| POST | `/admin/auth/register` | 用户注册 |

### 管理接口（需要 Bearer Token）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/admin/auth/info` | 获取当前用户信息 |
| GET | `/admin/dashboard/overview` | 系统概览数据 |
| GET | `/admin/users` | 用户列表 |
| PUT | `/admin/users/:id` | 更新用户 |
| DELETE | `/admin/users/:id` | 删除用户 |
| GET | `/admin/pipeline/nodes` | 管网节点列表 |
| POST | `/admin/pipeline/nodes` | 新增节点 |
| PUT | `/admin/pipeline/nodes/:id` | 更新节点 |
| DELETE | `/admin/pipeline/nodes/:id` | 删除节点 |
| GET | `/admin/pipeline/nodes/nearby` | 空间查询：附近节点 |
| GET | `/admin/pipeline/conduits` | 管段列表 |
| POST | `/admin/pipeline/conduits` | 新增管段 |
| PUT | `/admin/pipeline/conduits/:id` | 更新管段 |
| DELETE | `/admin/pipeline/conduits/:id` | 删除管段 |
| GET | `/admin/pipeline/stats` | 管网统计 |
| GET | `/admin/simulations` | 模拟记录列表 |
| DELETE | `/admin/simulations/:id` | 删除记录 |

---

## 七、对原有项目的影响

### 修改的文件（共3个，改动极小）

1. **`src/router/index.js`**
   - 新增 `import { isLoggedIn }` 导入
   - 新增 `/login` 路由
   - 新增 `beforeEach` 导航守卫（6行代码）

2. **`src/App.vue`**
   - template 中增加 `v-if="isLoginPage"` 判断
   - script 中增加 `useRoute()` 和 `isLoginPage` 计算属性

3. **`vite.config.js`**
   - proxy 中新增 `/admin` 代理到 8082 端口（3行代码）

### 新增的文件（2个）

1. **`src/views/Login.vue`** - 登录页面组件
2. **`src/utils/auth.js`** - 认证工具函数

### 保证不影响原有功能

- 所有原有路由和组件完全不变
- Cesium 三维场景初始化不受影响
- SWMM 模拟功能不受影响
- 原有后端 s-m-p 完全不需要修改
- 如果想临时关闭登录功能，只需在 `router/index.js` 中注释掉 `beforeEach` 即可

---

## 八、常见问题

### Q: PostgreSQL 连不上？
检查 PostgreSQL 服务是否启动：
```bash
# Windows 服务
net start postgresql-x64-16
```

### Q: 如何修改数据库密码？
修改 `admin-system/backend/src/main/resources/application.yml` 中的 `password` 字段。

### Q: 如何关闭登录功能？
在 `mianchi/mianchi/src/router/index.js` 中，将 `beforeEach` 部分注释掉即可。

### Q: 管理系统和三维系统的 token 是通用的吗？
是的，两个前端使用同一个后端 API（端口 8082）进行认证，JWT 令牌格式一致。但存储 key 不同（`flood_token` vs `admin_token`），所以需要分别登录。

### Q: 如何添加新用户？
方法一：通过管理系统的"用户管理"页面。
方法二：调用 API `POST /admin/auth/register`。
方法三：直接 SQL 插入到 `sys_user` 表。
