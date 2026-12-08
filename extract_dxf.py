import ezdxf
import json

doc = ezdxf.readfile(r'C:\Users\Administrator\Desktop\排水系统.dxf')
msp = doc.modelspace()

entity_types = {}
for e in msp:
    t = e.dxftype()
    entity_types[t] = entity_types.get(t, 0) + 1

print('DXF实体类型统计:')
for t, count in sorted(entity_types.items(), key=lambda x: -x[1]):
    print(f'  {t}: {count}')

lines = []
for e in msp.query('LINE'):
    start = (e.dxf.start.x, e.dxf.start.y)
    end = (e.dxf.end.x, e.dxf.end.y)
    length = ((start[0]-end[0])**2 + (start[1]-end[1])**2)**0.5
    lines.append((start, end, length))

print(f'\nLINE总数: {len(lines)}')
print(f'长度>0: {sum(1 for l in lines if l[2] > 0)}')
print(f'长度>1: {sum(1 for l in lines if l[2] > 1)}')
print(f'长度>5: {sum(1 for l in lines if l[2] > 5)}')
print(f'长度>10: {sum(1 for l in lines if l[2] > 10)}')

lwpoly_count = sum(1 for _ in msp.query('LWPOLYLINE'))
poly_count = sum(1 for _ in msp.query('POLYLINE'))
print(f'\nLWPOLYLINE: {lwpoly_count}')
print(f'POLYLINE: {poly_count}')

# 提取所有线段（包括LWPOLYLINE和POLYLINE中的线段）
all_segments = []

for e in msp.query('LINE'):
    x1, y1 = e.dxf.start.x, e.dxf.start.y
    x2, y2 = e.dxf.end.x, e.dxf.end.y
    length = ((x1-x2)**2 + (y1-y2)**2)**0.5
    if length > 0.5:
        all_segments.append([x1, y1, x2, y2, length])

for e in msp.query('LWPOLYLINE'):
    points = list(e.get_points(format='xy'))
    for i in range(len(points) - 1):
        x1, y1 = points[i]
        x2, y2 = points[i+1]
        length = ((x1-x2)**2 + (y1-y2)**2)**0.5
        if length > 0.5:
            all_segments.append([x1, y1, x2, y2, length])

for e in msp.query('POLYLINE'):
    vertices = list(e.vertices)
    for i in range(len(vertices) - 1):
        x1, y1 = vertices[i].dxf.location.x, vertices[i].dxf.location.y
        x2, y2 = vertices[i+1].dxf.location.x, vertices[i+1].dxf.location.y
        length = ((x1-x2)**2 + (y1-y2)**2)**0.5
        if length > 0.5:
            all_segments.append([x1, y1, x2, y2, length])

print(f'\n所有线段总数: {len(all_segments)}')

# 保存完整数据
with open(r'C:\Users\Administrator\Desktop\bishe\cad_data_full.json', 'w', encoding='utf-8') as f:
    json.dump({"segments": all_segments}, f, ensure_ascii=False)

print(f'完整数据已保存到 cad_data_full.json')
