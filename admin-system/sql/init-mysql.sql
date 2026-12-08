-- ============================================================
-- 城市内涝模拟分析系统 - MySQL 数据库初始化脚本
-- 在 Navicat 中：先创建数据库 flood_admin，然后在该库中执行本脚本
-- ============================================================

-- ============================================================
-- 用户表
-- ============================================================
CREATE TABLE IF NOT EXISTS sys_user (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    real_name   VARCHAR(50),
    role        VARCHAR(20)  NOT NULL DEFAULT 'user',
    avatar      VARCHAR(255),
    email       VARCHAR(100),
    phone       VARCHAR(20),
    status      TINYINT      NOT NULL DEFAULT 1,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 管网节点表（含 MySQL 空间字段）
-- 数据来源：src/data/networkData.js 中的 CUMT_NETWORK.nodes
-- ============================================================
CREATE TABLE IF NOT EXISTS pipeline_node (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    node_name       VARCHAR(50) NOT NULL UNIQUE,
    node_type       VARCHAR(20) NOT NULL DEFAULT 'JUNCTION',
    longitude       DOUBLE NOT NULL,
    latitude        DOUBLE NOT NULL,
    elevation       DOUBLE DEFAULT 0,
    max_depth       DOUBLE DEFAULT 2.0,
    catchment_area  DOUBLE DEFAULT 0,
    catchment_width DOUBLE DEFAULT 0,
    imperv_percent  DOUBLE DEFAULT 50,
    geom            POINT NOT NULL SRID 0,
    description     TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    SPATIAL INDEX idx_node_geom (geom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 管网管段表（含 MySQL 空间线段）
-- 数据来源：src/data/networkData.js 中的 CUMT_NETWORK.conduits
-- ============================================================
CREATE TABLE IF NOT EXISTS pipeline_conduit (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    conduit_name    VARCHAR(50) NOT NULL UNIQUE,
    from_node       VARCHAR(50) NOT NULL,
    to_node         VARCHAR(50) NOT NULL,
    length          DOUBLE DEFAULT 0,
    diameter        DOUBLE DEFAULT 0.6,
    roughness       DOUBLE DEFAULT 0.013,
    slope           DOUBLE DEFAULT 0,
    material        VARCHAR(50) DEFAULT 'PE',
    shape           VARCHAR(20) DEFAULT 'CIRCULAR',
    geom            LINESTRING NOT NULL SRID 0,
    description     TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    SPATIAL INDEX idx_conduit_geom (geom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 模拟记录表
-- ============================================================
CREATE TABLE IF NOT EXISTS simulation_record (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    run_id          VARCHAR(100) NOT NULL UNIQUE,
    user_id         INT,
    sim_type        VARCHAR(30) DEFAULT 'SWMM',
    rain_duration   DOUBLE,
    rain_intensity  DOUBLE,
    return_period   DOUBLE,
    status          VARCHAR(20) DEFAULT 'pending',
    result_summary  JSON,
    inp_path        VARCHAR(500),
    rpt_path        VARCHAR(500),
    out_path        VARCHAR(500),
    started_at      DATETIME,
    finished_at     DATETIME,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES sys_user(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 内涝事件表
-- ============================================================
CREATE TABLE IF NOT EXISTS flood_event (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    simulation_id   INT,
    node_name       VARCHAR(50),
    max_flood_depth DOUBLE,
    flood_duration  DOUBLE,
    flood_area      DOUBLE,
    flood_region    POLYGON DEFAULT NULL,
    risk_level      VARCHAR(10) DEFAULT 'low',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (simulation_id) REFERENCES simulation_record(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 操作日志表
-- ============================================================
CREATE TABLE IF NOT EXISTS sys_log (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT,
    username        VARCHAR(50),
    action          VARCHAR(100),
    module          VARCHAR(50),
    detail          TEXT,
    ip              VARCHAR(50),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES sys_user(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 插入管网节点数据（与 networkData.js CUMT_NETWORK.nodes 完全一致）
-- ============================================================
INSERT INTO pipeline_node (node_name, node_type, longitude, latitude, elevation, max_depth, catchment_area, catchment_width, imperv_percent, geom, description) VALUES
-- 主干管 (西北→东南)
('J1',  'JUNCTION', 117.1365, 34.2205, 54.0, 3.0, 6.0,  80,  82, POINT(117.1365, 34.2205), '主干管起点'),
('J2',  'JUNCTION', 117.1385, 34.2190, 53.0, 3.0, 8.0,  90,  85, POINT(117.1385, 34.2190), '主干管节点2'),
('J3',  'JUNCTION', 117.1405, 34.2175, 52.0, 3.5, 12.0, 120, 88, POINT(117.1405, 34.2175), '主干管汇合节点'),
('J4',  'JUNCTION', 117.1425, 34.2160, 51.0, 3.5, 10.0, 100, 86, POINT(117.1425, 34.2160), '主干管节点4'),
('J5',  'JUNCTION', 117.1445, 34.2145, 50.0, 4.0, 11.0, 110, 87, POINT(117.1445, 34.2145), '主干管节点5'),
('J6',  'JUNCTION', 117.1460, 34.2130, 49.0, 4.0, 9.0,  95,  85, POINT(117.1460, 34.2130), '主干管末端'),
-- 北侧支线（宿舍区）
('J7',  'JUNCTION', 117.1375, 34.2210, 54.5, 2.5, 5.0,  60,  80, POINT(117.1375, 34.2210), '北侧支线-宿舍区'),
('J8',  'JUNCTION', 117.1400, 34.2200, 53.5, 2.5, 7.0,  70,  83, POINT(117.1400, 34.2200), '北侧支线-宿舍区'),
('J9',  'JUNCTION', 117.1430, 34.2190, 52.5, 3.0, 6.5,  75,  84, POINT(117.1430, 34.2190), '北侧支线-宿舍区'),
-- 南侧支线（教学区）
('J10', 'JUNCTION', 117.1370, 34.2175, 53.0, 2.5, 5.5,  65,  88, POINT(117.1370, 34.2175), '南侧支线-教学区'),
('J11', 'JUNCTION', 117.1395, 34.2160, 51.5, 3.0, 8.0,  80,  90, POINT(117.1395, 34.2160), '南侧支线-教学区'),
('J12', 'JUNCTION', 117.1420, 34.2145, 50.5, 3.0, 7.5,  75,  87, POINT(117.1420, 34.2145), '南侧支线-教学区'),
-- 西南低洼区（绿地/运动场）
('J13', 'JUNCTION', 117.1355, 34.2165, 52.0, 2.0, 4.0,  50,  55, POINT(117.1355, 34.2165), '西南低洼区-绿地'),
('J14', 'JUNCTION', 117.1380, 34.2150, 50.5, 2.5, 5.0,  55,  60, POINT(117.1380, 34.2150), '西南低洼区-绿地'),
-- 东侧支线
('J15', 'JUNCTION', 117.1450, 34.2175, 51.5, 3.0, 6.0,  70,  82, POINT(117.1450, 34.2175), '东侧支线'),
-- 出水口（南湖方向）
('O1',  'OUTFALL',  117.1475, 34.2115, 47.0, 0.0, 0.0,  0,   0,  POINT(117.1475, 34.2115), '出水口-南湖方向');

-- ============================================================
-- 插入管网管段数据（与 networkData.js CUMT_NETWORK.conduits 完全一致）
-- ============================================================
INSERT INTO pipeline_conduit (conduit_name, from_node, to_node, length, diameter, roughness, shape, geom, description) VALUES
-- 主干管（管径从上游 0.6m 递增到出水口 1.8m）
('C1',  'J1',  'J2',  200, 0.6, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1365 34.2205, 117.1385 34.2190)'), '主干管段1'),
('C2',  'J2',  'J3',  200, 0.8, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1385 34.2190, 117.1405 34.2175)'), '主干管段2'),
('C3',  'J3',  'J4',  200, 1.0, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1405 34.2175, 117.1425 34.2160)'), '主干管段3'),
('C4',  'J4',  'J5',  200, 1.2, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1425 34.2160, 117.1445 34.2145)'), '主干管段4'),
('C5',  'J5',  'J6',  200, 1.5, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1445 34.2145, 117.1460 34.2130)'), '主干管段5'),
('C6',  'J6',  'O1',  250, 1.8, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1460 34.2130, 117.1475 34.2115)'), '主干管→出水口'),
-- 北侧支线→主干
('C7',  'J7',  'J1',  180, 0.5, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1375 34.2210, 117.1365 34.2205)'), '北侧支线→J1'),
('C8',  'J8',  'J3',  250, 0.6, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1400 34.2200, 117.1405 34.2175)'), '北侧支线→J3'),
('C9',  'J9',  'J4',  300, 0.7, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1430 34.2190, 117.1425 34.2160)'), '北侧支线→J4'),
-- 南侧支线→主干
('C10', 'J10', 'J2',  200, 0.5, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1370 34.2175, 117.1385 34.2190)'), '南侧支线→J2'),
('C11', 'J11', 'J3',  180, 0.6, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1395 34.2160, 117.1405 34.2175)'), '南侧支线→J3'),
('C12', 'J12', 'J5',  200, 0.7, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1420 34.2145, 117.1445 34.2145)'), '南侧支线→J5'),
-- 西南低洼区→主干（管径小，易满管溢流）
('C13', 'J13', 'J14', 280, 0.4, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1355 34.2165, 117.1380 34.2150)'), '西南低洼区内部'),
('C14', 'J14', 'J3',  350, 0.5, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1380 34.2150, 117.1405 34.2175)'), '西南低洼区→J3'),
-- 东侧支线→主干
('C15', 'J15', 'J5',  300, 0.6, 0.013, 'CIRCULAR', ST_GeomFromText('LINESTRING(117.1450 34.2175, 117.1445 34.2145)'), '东侧支线→J5');

-- ============================================================
-- MySQL 空间查询示例
-- ============================================================
-- 查询某坐标 1km 范围内的节点
-- SELECT * FROM pipeline_node
-- WHERE ST_Distance_Sphere(geom, POINT(117.14, 34.22)) < 1000;

-- 查询两节点直线距离（米）
-- SELECT ST_Distance_Sphere(a.geom, b.geom) AS distance_m
-- FROM pipeline_node a, pipeline_node b
-- WHERE a.node_name = 'J1' AND b.node_name = 'O1';
