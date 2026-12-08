# -*- coding: utf-8 -*-
"""从 DWG 文件提取排水管网数据并生成 MySQL INSERT 语句"""

import ezdxf
import json
import sys

def extract(dwg_path):
    doc = ezdxf.readfile(dwg_path)
    msp = doc.modelspace()

    nodes = []
    pipes = []

    # 提取节点 (POINT, INSERT/BLOCK, CIRCLE)
    for e in msp.query('POINT'):
        nodes.append({'x': e.dxf.location.x, 'y': e.dxf.location.y, 'z': e.dxf.location.z, 'layer': e.dxf.layer, 'src': 'POINT'})
    for e in msp.query('INSERT'):
        nodes.append({'x': e.dxf.insert.x, 'y': e.dxf.insert.y, 'z': e.dxf.insert.z, 'layer': e.dxf.layer, 'src': 'BLOCK:' + e.dxf.name})
    for e in msp.query('CIRCLE'):
        nodes.append({'x': e.dxf.center.x, 'y': e.dxf.center.y, 'z': e.dxf.center.z, 'layer': e.dxf.layer, 'src': 'CIRCLE'})

    # 提取管道线 (LINE, LWPOLYLINE, POLYLINE)
    for e in msp.query('LINE'):
        pipes.append({'sx': e.dxf.start.x, 'sy': e.dxf.start.y, 'sz': e.dxf.start.z,
                       'ex': e.dxf.end.x, 'ey': e.dxf.end.y, 'ez': e.dxf.end.z, 'layer': e.dxf.layer, 'src': 'LINE'})
    for e in msp.query('LWPOLYLINE'):
        pts = list(e.get_points())
        if len(pts) >= 2:
            pipes.append({'sx': pts[0][0], 'sy': pts[0][1], 'sz': 0,
                           'ex': pts[-1][0], 'ey': pts[-1][1], 'ez': 0, 'layer': e.dxf.layer, 'src': 'LWPOLY'})
    for e in msp.query('POLYLINE'):
        vs = list(e.vertices)
        if len(vs) >= 2:
            pipes.append({'sx': vs[0].dxf.location.x, 'sy': vs[0].dxf.location.y, 'sz': vs[0].dxf.location.z,
                           'ex': vs[-1].dxf.location.x, 'ey': vs[-1].dxf.location.y, 'ez': vs[-1].dxf.location.z,
                           'layer': e.dxf.layer, 'src': 'POLY'})

    print("Nodes: %d" % len(nodes))
    print("Pipes: %d" % len(pipes))

    # 输出图层统计
    node_layers = {}
    for n in nodes:
        layer = n['layer']
        node_layers[layer] = node_layers.get(layer, 0) + 1
    print("\nNode layers:")
    for k, v in sorted(node_layers.items(), key=lambda x: -x[1]):
        print("  %s: %d" % (k, v))

    pipe_layers = {}
    for p in pipes:
        layer = p['layer']
        pipe_layers[layer] = pipe_layers.get(layer, 0) + 1
    print("\nPipe layers:")
    for k, v in sorted(pipe_layers.items(), key=lambda x: -x[1]):
        print("  %s: %d" % (k, v))

    # 坐标范围
    if nodes:
        xs = [n['x'] for n in nodes]
        ys = [n['y'] for n in nodes]
        print("\nCoord range:")
        print("  X: %.2f ~ %.2f" % (min(xs), max(xs)))
        print("  Y: %.2f ~ %.2f" % (min(ys), max(ys)))
        if max(xs) > 1000:
            print("  WARNING: Large coords detected, likely projected (not lon/lat)")

    # 保存完整数据为 JSON
    out = {'nodes': nodes, 'pipes': pipes}
    with open('extracted_network.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("\nSaved to extracted_network.json")

if __name__ == '__main__':
    path = sys.argv[1] if len(sys.argv) > 1 else r"c:\Users\Administrator\Desktop\排水系统.dwg"
    extract(path)
