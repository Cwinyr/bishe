# -*- coding: utf-8 -*-
"""
生成模拟管网数据 SQL（修正版）
修复：1.长度与坐标一致 2.管径>=0.3m 3.每区单点连主干 4.长管段补中间井
"""

import random
import math

random.seed(2026)

MAIN_NODES = {
    'J1':  (117.1365, 34.2205, 54.0),
    'J2':  (117.1385, 34.2190, 53.0),
    'J3':  (117.1405, 34.2175, 52.0),
    'J4':  (117.1425, 34.2160, 51.0),
    'J5':  (117.1445, 34.2145, 50.0),
    'J6':  (117.1460, 34.2130, 49.0),
    'J7':  (117.1375, 34.2210, 54.5),
    'J8':  (117.1400, 34.2200, 53.5),
    'J9':  (117.1430, 34.2190, 52.5),
    'J10': (117.1370, 34.2175, 53.0),
    'J11': (117.1395, 34.2160, 51.5),
    'J12': (117.1420, 34.2145, 50.5),
    'J13': (117.1355, 34.2165, 52.0),
    'J14': (117.1380, 34.2150, 50.5),
    'J15': (117.1450, 34.2175, 51.5),
}

COS_LAT = math.cos(math.radians(34.22))
M_PER_DEG_LON = 111000 * COS_LAT
M_PER_DEG_LAT = 111000


def geo_dist(lon1, lat1, lon2, lat2):
    dx = (lon2 - lon1) * M_PER_DEG_LON
    dy = (lat2 - lat1) * M_PER_DEG_LAT
    return math.sqrt(dx * dx + dy * dy)


def interp(lon1, lat1, e1, lon2, lat2, e2, t):
    return (
        round(lon1 + (lon2 - lon1) * t, 6),
        round(lat1 + (lat2 - lat1) * t, 6),
        round(e1 + (e2 - e1) * t, 1),
    )


ZONES = [
    {
        'name': 'A-北区学生宿舍',
        'center': (117.1378, 34.2218),
        'spread': (0.0020, 0.0012),
        'elev': (53.5, 2.0),
        'imperv': (76, 88),
        'count': 32,
        'connect_to': 'J7',
        'dia': (0.30, 0.60),
        'materials': ['PE', 'PVC', 'PE', 'PVC'],
        'desc': '北区宿舍',
    },
    {
        'name': 'B-中部教学楼群',
        'center': (117.1398, 34.2185),
        'spread': (0.0018, 0.0012),
        'elev': (52.0, 2.0),
        'imperv': (82, 93),
        'count': 30,
        'connect_to': 'J3',
        'dia': (0.30, 0.70),
        'materials': ['PE', 'PVC', 'RC'],
        'desc': '中部教学区',
    },
    {
        'name': 'C-南部科研实验楼',
        'center': (117.1438, 34.2155),
        'spread': (0.0018, 0.0012),
        'elev': (50.0, 2.0),
        'imperv': (80, 91),
        'count': 26,
        'connect_to': 'J4',
        'dia': (0.30, 0.65),
        'materials': ['PE', 'PVC', 'RC'],
        'desc': '南部科研区',
    },
    {
        'name': 'D-西南运动场绿地',
        'center': (117.1355, 34.2158),
        'spread': (0.0015, 0.0012),
        'elev': (51.5, 2.5),
        'imperv': (30, 60),
        'count': 22,
        'connect_to': 'J13',
        'dia': (0.30, 0.50),
        'materials': ['PE', 'PVC'],
        'desc': '西南运动绿地',
    },
    {
        'name': 'E-东部生活服务区',
        'center': (117.1458, 34.2170),
        'spread': (0.0015, 0.0012),
        'elev': (50.5, 2.0),
        'imperv': (70, 86),
        'count': 26,
        'connect_to': 'J15',
        'dia': (0.30, 0.60),
        'materials': ['PE', 'PVC'],
        'desc': '东部生活区',
    },
    {
        'name': 'F-中央广场图书馆',
        'center': (117.1412, 34.2198),
        'spread': (0.0014, 0.0010),
        'elev': (52.5, 1.5),
        'imperv': (86, 96),
        'count': 20,
        'connect_to': 'J8',
        'dia': (0.30, 0.55),
        'materials': ['PE', 'PVC'],
        'desc': '中央广场',
    },
    {
        'name': 'G-西北入口停车场',
        'center': (117.1348, 34.2208),
        'spread': (0.0012, 0.0008),
        'elev': (54.5, 1.5),
        'imperv': (82, 94),
        'count': 16,
        'connect_to': 'J1',
        'dia': (0.30, 0.50),
        'materials': ['PE', 'PVC'],
        'desc': '西北停车场',
    },
    {
        'name': 'H-东南湖滨景观带',
        'center': (117.1465, 34.2130),
        'spread': (0.0014, 0.0010),
        'elev': (48.0, 2.0),
        'imperv': (40, 65),
        'count': 18,
        'connect_to': 'J6',
        'dia': (0.30, 0.50),
        'materials': ['PE', 'PVC'],
        'desc': '东南湖滨带',
    },
]

MAX_PIPE_LEN = 80  # 超过此距离(m)则插入中间检查井

all_nodes = []
all_conduits = []
node_seq = 16
conduit_seq = 16


def add_node(name, lon, lat, elev, max_depth, area, width, imperv, desc):
    all_nodes.append({
        'name': name, 'lon': lon, 'lat': lat,
        'elev': elev, 'max_depth': max_depth,
        'area': area, 'width': width, 'imperv': imperv,
        'desc': desc,
    })


def add_conduit(from_n, to_n, dia, mat, desc):
    rough = 0.014 if mat == 'RC' else 0.013
    length = round(geo_dist(from_n['lon'], from_n['lat'], to_n['lon'], to_n['lat']))
    if length < 5:
        length = 5
    all_conduits.append({
        'name': 'C%d' % next_cid(),
        'from_name': from_n['name'], 'to_name': to_n['name'],
        'from_lon': from_n['lon'], 'from_lat': from_n['lat'],
        'to_lon': to_n['lon'], 'to_lat': to_n['lat'],
        'length': length, 'dia': round(dia, 2), 'rough': rough,
        'mat': mat, 'desc': desc,
    })


_cid = [16]
def next_cid():
    v = _cid[0]
    _cid[0] += 1
    return v


def node_dict(name, lon, lat, elev):
    return {'name': name, 'lon': lon, 'lat': lat, 'elev': elev}


for zone in ZONES:
    cx, cy = zone['center']
    sx, sy = zone['spread']
    e_base, e_range = zone['elev']
    imp_lo, imp_hi = zone['imperv']
    d_lo, d_hi = zone['dia']

    zone_nodes = []
    for _ in range(zone['count']):
        lon = round(cx + (random.random() - 0.5) * 2 * sx, 6)
        lat = round(cy + (random.random() - 0.5) * 2 * sy, 6)
        elev = round(e_base + random.random() * e_range, 1)
        max_depth = round(1.5 + random.random() * 2.5, 1)
        area = round(0.3 + random.random() * 3.5, 2)
        width = int(15 + random.random() * 55)
        imperv = int(imp_lo + random.random() * (imp_hi - imp_lo))
        name = 'J%d' % node_seq
        node_seq += 1
        n = {
            'name': name, 'lon': lon, 'lat': lat,
            'elev': elev, 'max_depth': max_depth,
            'area': area, 'width': width, 'imperv': imperv,
            'desc': zone['desc'],
        }
        zone_nodes.append(n)
        all_nodes.append(n)

    # Build tree: sort by elevation desc, connect to nearest already-connected node
    zone_nodes.sort(key=lambda n: -n['elev'])
    connected = [zone_nodes[0]]

    for i in range(1, len(zone_nodes)):
        node = zone_nodes[i]
        best = min(connected, key=lambda c: geo_dist(node['lon'], node['lat'], c['lon'], c['lat']))
        dist = geo_dist(node['lon'], node['lat'], best['lon'], best['lat'])

        dia = max(d_lo, round(d_lo + random.random() * (d_hi - d_lo), 2))
        mat = random.choice(zone['materials'])

        if dist <= MAX_PIPE_LEN:
            add_conduit(node, best, dia, mat, zone['desc'])
        else:
            # Insert intermediate nodes every ~60m
            segs = max(2, round(dist / 60))
            prev = node
            for s in range(1, segs):
                t = s / segs
                ml, mt, me = interp(node['lon'], node['lat'], node['elev'],
                                     best['lon'], best['lat'], best['elev'], t)
                mid_name = 'J%d' % node_seq
                node_seq += 1
                mid_depth = round(1.5 + random.random() * 2.0, 1)
                mid_area = round(0.2 + random.random() * 1.5, 2)
                mid_width = int(15 + random.random() * 40)
                mid_imperv = int(imp_lo + random.random() * (imp_hi - imp_lo))
                add_node(mid_name, ml, mt, me, mid_depth, mid_area, mid_width, mid_imperv, zone['desc'])
                mid_node = node_dict(mid_name, ml, mt, me)
                add_conduit(prev, mid_node, dia, mat, zone['desc'])
                prev = mid_node
                connected.append({'name': mid_name, 'lon': ml, 'lat': mt, 'elev': me,
                                   'max_depth': mid_depth, 'area': mid_area,
                                   'width': mid_width, 'imperv': mid_imperv,
                                   'desc': zone['desc']})
            add_conduit(prev, best, dia, mat, zone['desc'])

        connected.append(node)

    # Connect zone to main trunk: single nearest node
    mn_name = zone['connect_to']
    mx, my, me = MAIN_NODES[mn_name]
    best_zone_node = min(zone_nodes, key=lambda zn: geo_dist(zn['lon'], zn['lat'], mx, my))
    dist = geo_dist(best_zone_node['lon'], best_zone_node['lat'], mx, my)
    dia = round(d_hi, 1)
    main_nd = node_dict(mn_name, mx, my, me)

    if dist <= MAX_PIPE_LEN:
        add_conduit(best_zone_node, main_nd, dia, 'PE', zone['desc'] + '->主干管')
    else:
        segs = max(2, round(dist / 60))
        prev = best_zone_node
        for s in range(1, segs):
            t = s / segs
            ml, mt, me2 = interp(best_zone_node['lon'], best_zone_node['lat'], best_zone_node['elev'],
                                  mx, my, me, t)
            mid_name = 'J%d' % node_seq
            node_seq += 1
            mid_depth = round(2.0 + random.random() * 1.5, 1)
            mid_area = round(0.3 + random.random() * 2.0, 2)
            mid_width = int(20 + random.random() * 40)
            mid_imperv = int(zone['imperv'][0] + random.random() * (zone['imperv'][1] - zone['imperv'][0]))
            add_node(mid_name, ml, mt, me2, mid_depth, mid_area, mid_width, mid_imperv, zone['desc'] + '->主干管')
            mid_node = node_dict(mid_name, ml, mt, me2)
            add_conduit(prev, mid_node, dia, 'PE', zone['desc'] + '->主干管')
            prev = mid_node
        add_conduit(prev, main_nd, dia, 'PE', zone['desc'] + '->主干管')


# ---- Output SQL ----
total_nodes = len(all_nodes)
total_conduits = len(all_conduits)

# Validate
min_dia = min(c['dia'] for c in all_conduits)
max_len = max(c['length'] for c in all_conduits)
lengths = [c['length'] for c in all_conduits]
avg_len = sum(lengths) / len(lengths)

print("-- ==========================================================")
print("-- 模拟管网数据（修正版）")
print("-- 新增节点: %d，新增管段: %d" % (total_nodes, total_conduits))
print("-- 加上原有 16+15，总计节点 %d，管段 %d" % (total_nodes + 16, total_conduits + 15))
print("-- 管径范围: %.2fm ~ %.2fm (最小>=0.30m)" % (min_dia, max(c['dia'] for c in all_conduits)))
print("-- 管长范围: %dm ~ %dm，平均 %dm" % (min(lengths), max_len, avg_len))
print("-- ==========================================================")
print()

print("INSERT INTO pipeline_node (node_name, node_type, longitude, latitude, elevation, max_depth, catchment_area, catchment_width, imperv_percent, geom, description) VALUES")
lines = []
for n in all_nodes:
    line = "('%s', 'JUNCTION', %s, %s, %s, %s, %s, %d, %d, POINT(%s, %s), '%s')" % (
        n['name'], n['lon'], n['lat'], n['elev'], n['max_depth'],
        n['area'], n['width'], n['imperv'],
        n['lon'], n['lat'], n['desc']
    )
    lines.append(line)
print(',\n'.join(lines) + ';')

print()

print("INSERT INTO pipeline_conduit (conduit_name, from_node, to_node, length, diameter, roughness, material, shape, geom, description) VALUES")
lines = []
for c in all_conduits:
    geom = "ST_GeomFromText('LINESTRING(%s %s, %s %s)')" % (
        c['from_lon'], c['from_lat'], c['to_lon'], c['to_lat']
    )
    line = "('%s', '%s', '%s', %d, %s, %s, '%s', 'CIRCULAR', %s, '%s')" % (
        c['name'], c['from_name'], c['to_name'],
        c['length'], c['dia'], c['rough'],
        c['mat'], geom, c['desc']
    )
    lines.append(line)
print(',\n'.join(lines) + ';')
