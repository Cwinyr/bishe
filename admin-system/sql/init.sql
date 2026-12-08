-- ============================================================
-- 城市内涝模拟分析系统 - 数据库初始化脚本
-- 数据库: PostgreSQL + PostGIS
-- ============================================================

-- 1. 创建数据库（在 psql 中以 postgres 用户执行）
-- CREATE DATABASE flood_analysis ENCODING 'UTF8';
-- \c flood_analysis

-- 2. 启用 PostGIS 扩展
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- 用户表：系统登录与权限管理
-- ============================================================
CREATE TABLE IF NOT EXISTS sys_user (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    real_name   VARCHAR(50),
    role        VARCHAR(20)  NOT NULL DEFAULT 'user',  -- admin / user
    avatar      VARCHAR(255),
    email       VARCHAR(100),
    phone       VARCHAR(20),
    status      SMALLINT     NOT NULL DEFAULT 1,        -- 1=启用 0=禁用
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 默认管理员（密码: admin123，使用 pgcrypto 的 crypt 加密）
INSERT INTO sys_user (username, password, real_name, role)
VALUES ('admin', crypt('admin123', gen_salt('bf')), '系统管理员', 'admin')
ON CONFLICT (username) DO NOTHING;

-- 默认普通用户
INSERT INTO sys_user (username, password, real_name, role)
VALUES ('user', crypt('user123', gen_salt('bf')), '普通用户', 'user')
ON CONFLICT (username) DO NOTHING;

-- ============================================================
-- 管网节点表：排水管网检查井/节点（含 PostGIS 空间字段）
-- ============================================================
CREATE TABLE IF NOT EXISTS pipeline_node (
    id              SERIAL PRIMARY KEY,
    node_name       VARCHAR(50) NOT NULL UNIQUE,         -- 节点编号，如 J1, J2
    node_type       VARCHAR(20) NOT NULL DEFAULT 'JUNCTION', -- JUNCTION / OUTFALL
    longitude       DOUBLE PRECISION NOT NULL,           -- 经度
    latitude        DOUBLE PRECISION NOT NULL,           -- 纬度
    elevation       DOUBLE PRECISION DEFAULT 0,          -- 地面高程(m)
    max_depth       DOUBLE PRECISION DEFAULT 2.0,        -- 最大深度(m)
    catchment_area  DOUBLE PRECISION DEFAULT 0,          -- 汇水面积(ha)
    catchment_width DOUBLE PRECISION DEFAULT 0,          -- 汇水宽度(m)
    imperv_percent  DOUBLE PRECISION DEFAULT 50,         -- 不透水率(%)
    geom            GEOMETRY(Point, 4326),               -- PostGIS 空间点（WGS84）
    description     TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 空间索引：加速空间查询
CREATE INDEX IF NOT EXISTS idx_pipeline_node_geom ON pipeline_node USING GIST (geom);

-- ============================================================
-- 管网管段表：排水管道/管段（含 PostGIS 空间线段）
-- ============================================================
CREATE TABLE IF NOT EXISTS pipeline_conduit (
    id              SERIAL PRIMARY KEY,
    conduit_name    VARCHAR(50) NOT NULL UNIQUE,         -- 管段编号，如 C1, C2
    from_node       VARCHAR(50) NOT NULL,                -- 起始节点
    to_node         VARCHAR(50) NOT NULL,                -- 终止节点
    length          DOUBLE PRECISION DEFAULT 0,          -- 管段长度(m)
    diameter        DOUBLE PRECISION DEFAULT 0.6,        -- 管径(m)
    roughness       DOUBLE PRECISION DEFAULT 0.013,      -- 曼宁粗糙系数
    slope           DOUBLE PRECISION DEFAULT 0,          -- 坡度
    material        VARCHAR(50) DEFAULT 'PE',            -- 管材
    geom            GEOMETRY(LineString, 4326),           -- PostGIS 空间线段
    description     TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_conduit_geom ON pipeline_conduit USING GIST (geom);

-- ============================================================
-- 模拟记录表：SWMM 模拟运行历史
-- ============================================================
CREATE TABLE IF NOT EXISTS simulation_record (
    id              SERIAL PRIMARY KEY,
    run_id          VARCHAR(100) NOT NULL UNIQUE,        -- 运行ID
    user_id         INTEGER REFERENCES sys_user(id),
    sim_type        VARCHAR(30) DEFAULT 'SWMM',         -- 模拟类型
    rain_duration   DOUBLE PRECISION,                    -- 降雨历时(min)
    rain_intensity  DOUBLE PRECISION,                    -- 降雨强度(mm/h)
    return_period   DOUBLE PRECISION,                    -- 重现期(年)
    status          VARCHAR(20) DEFAULT 'pending',       -- pending/running/completed/failed
    result_summary  JSONB,                               -- 结果摘要(JSON格式)
    inp_path        VARCHAR(500),                        -- INP文件路径
    rpt_path        VARCHAR(500),                        -- RPT报告路径
    out_path        VARCHAR(500),                        -- OUT文件路径
    started_at      TIMESTAMP,
    finished_at     TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 内涝事件表：记录淹没区域与深度
-- ============================================================
CREATE TABLE IF NOT EXISTS flood_event (
    id              SERIAL PRIMARY KEY,
    simulation_id   INTEGER REFERENCES simulation_record(id),
    node_name       VARCHAR(50),
    max_flood_depth DOUBLE PRECISION,                    -- 最大淹没深度(m)
    flood_duration  DOUBLE PRECISION,                    -- 淹没时长(min)
    flood_area      DOUBLE PRECISION,                    -- 淹没面积(m²)
    flood_region    GEOMETRY(Polygon, 4326),             -- PostGIS 淹没区域多边形
    risk_level      VARCHAR(10) DEFAULT 'low',           -- low/medium/high/critical
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flood_event_region ON flood_event USING GIST (flood_region);

-- ============================================================
-- 操作日志表：系统审计日志
-- ============================================================
CREATE TABLE IF NOT EXISTS sys_log (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES sys_user(id),
    username        VARCHAR(50),
    action          VARCHAR(100),                        -- 操作类型
    module          VARCHAR(50),                         -- 所属模块
    detail          TEXT,                                -- 操作详情
    ip              VARCHAR(50),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 示例：插入矿大南湖校区管网数据（与现有 networkData.js 对应）
-- ============================================================
INSERT INTO pipeline_node (node_name, node_type, longitude, latitude, elevation, max_depth, catchment_area, catchment_width, imperv_percent, geom) VALUES
('J1',  'JUNCTION', 117.1365, 34.2205, 54.0, 3.0, 6.0,  80,  82, ST_SetSRID(ST_MakePoint(117.1365, 34.2205), 4326)),
('J2',  'JUNCTION', 117.1378, 34.2197, 52.5, 3.5, 7.0,  90,  78, ST_SetSRID(ST_MakePoint(117.1378, 34.2197), 4326)),
('J3',  'JUNCTION', 117.1392, 34.2188, 50.8, 4.0, 8.5,  100, 75, ST_SetSRID(ST_MakePoint(117.1392, 34.2188), 4326)),
('J4',  'JUNCTION', 117.1408, 34.2178, 49.0, 4.5, 9.0,  110, 72, ST_SetSRID(ST_MakePoint(117.1408, 34.2178), 4326)),
('J5',  'JUNCTION', 117.1425, 34.2168, 47.5, 5.0, 10.0, 120, 70, ST_SetSRID(ST_MakePoint(117.1425, 34.2168), 4326)),
('J6',  'JUNCTION', 117.1442, 34.2158, 46.0, 5.5, 11.0, 130, 68, ST_SetSRID(ST_MakePoint(117.1442, 34.2158), 4326)),
('J7',  'JUNCTION', 117.1370, 34.2215, 55.0, 3.0, 5.0,  70,  85, ST_SetSRID(ST_MakePoint(117.1370, 34.2215), 4326)),
('J8',  'JUNCTION', 117.1382, 34.2210, 53.5, 3.0, 5.5,  75,  83, ST_SetSRID(ST_MakePoint(117.1382, 34.2210), 4326)),
('J9',  'JUNCTION', 117.1390, 34.2205, 52.0, 3.5, 6.0,  80,  80, ST_SetSRID(ST_MakePoint(117.1390, 34.2205), 4326)),
('J10', 'JUNCTION', 117.1395, 34.2178, 51.0, 3.5, 7.0,  85,  76, ST_SetSRID(ST_MakePoint(117.1395, 34.2178), 4326)),
('J11', 'JUNCTION', 117.1405, 34.2185, 50.5, 3.5, 6.5,  85,  74, ST_SetSRID(ST_MakePoint(117.1405, 34.2185), 4326)),
('J12', 'JUNCTION', 117.1412, 34.2182, 49.5, 4.0, 7.5,  90,  73, ST_SetSRID(ST_MakePoint(117.1412, 34.2182), 4326)),
('J13', 'JUNCTION', 117.1355, 34.2180, 53.0, 3.5, 8.0,  100, 60, ST_SetSRID(ST_MakePoint(117.1355, 34.2180), 4326)),
('J14', 'JUNCTION', 117.1362, 34.2188, 52.5, 3.5, 7.0,  90,  65, ST_SetSRID(ST_MakePoint(117.1362, 34.2188), 4326)),
('J15', 'JUNCTION', 117.1448, 34.2172, 47.0, 4.0, 6.5,  85,  75, ST_SetSRID(ST_MakePoint(117.1448, 34.2172), 4326)),
('O1',  'OUTFALL',  117.1460, 34.2150, 44.0, 0.0, 0.0,  0,   0,  ST_SetSRID(ST_MakePoint(117.1460, 34.2150), 4326))
ON CONFLICT (node_name) DO NOTHING;

INSERT INTO pipeline_conduit (conduit_name, from_node, to_node, length, diameter, roughness, geom) VALUES
('C1',  'J1',  'J2',  200, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1365,34.2205), ST_MakePoint(117.1378,34.2197)), 4326)),
('C2',  'J2',  'J3',  180, 0.8, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1378,34.2197), ST_MakePoint(117.1392,34.2188)), 4326)),
('C3',  'J3',  'J4',  200, 1.0, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1392,34.2188), ST_MakePoint(117.1408,34.2178)), 4326)),
('C4',  'J4',  'J5',  220, 1.0, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1408,34.2178), ST_MakePoint(117.1425,34.2168)), 4326)),
('C5',  'J5',  'J6',  200, 1.2, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1425,34.2168), ST_MakePoint(117.1442,34.2158)), 4326)),
('C6',  'J6',  'O1',  220, 1.5, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1442,34.2158), ST_MakePoint(117.1460,34.2150)), 4326)),
('C7',  'J7',  'J8',  160, 0.4, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1370,34.2215), ST_MakePoint(117.1382,34.2210)), 4326)),
('C8',  'J8',  'J9',  140, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1382,34.2210), ST_MakePoint(117.1390,34.2205)), 4326)),
('C9',  'J9',  'J3',  190, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1390,34.2205), ST_MakePoint(117.1392,34.2188)), 4326)),
('C10', 'J10', 'J11', 150, 0.4, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1395,34.2178), ST_MakePoint(117.1405,34.2185)), 4326)),
('C11', 'J11', 'J12', 120, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1405,34.2185), ST_MakePoint(117.1412,34.2182)), 4326)),
('C12', 'J12', 'J4',  130, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1412,34.2182), ST_MakePoint(117.1408,34.2178)), 4326)),
('C13', 'J13', 'J14', 170, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1355,34.2180), ST_MakePoint(117.1362,34.2188)), 4326)),
('C14', 'J14', 'J1',  190, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1362,34.2188), ST_MakePoint(117.1365,34.2205)), 4326)),
('C15', 'J15', 'J6',  160, 0.6, 0.013, ST_SetSRID(ST_MakeLine(ST_MakePoint(117.1448,34.2172), ST_MakePoint(117.1442,34.2158)), 4326))
ON CONFLICT (conduit_name) DO NOTHING;

-- ============================================================
-- PostGIS 常用空间查询示例（供参考）
-- ============================================================

-- 查询某个坐标 1km 范围内的所有节点
-- SELECT * FROM pipeline_node
-- WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(117.14, 34.22), 4326)::geography, 1000);

-- 查询两个节点之间的直线距离（米）
-- SELECT ST_Distance(a.geom::geography, b.geom::geography) AS distance_m
-- FROM pipeline_node a, pipeline_node b
-- WHERE a.node_name = 'J1' AND b.node_name = 'O1';

-- 查询所有管道的总长度（米）
-- SELECT SUM(ST_Length(geom::geography)) AS total_length_m FROM pipeline_conduit;

-- 查询某区域内的所有淹没事件
-- SELECT * FROM flood_event
-- WHERE ST_Contains(flood_region, ST_SetSRID(ST_MakePoint(117.14, 34.22), 4326));
