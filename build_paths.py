import json
import math
from collections import defaultdict

with open(r"C:\Users\Administrator\Desktop\bishe\cad_data_full.json", "r") as f:
    data = json.load(f)

segments = data["segments"]

all_x = [seg[0] for seg in segments] + [seg[2] for seg in segments]
all_y = [seg[1] for seg in segments] + [seg[3] for seg in segments]
mid_x = (min(all_x) + max(all_x)) / 2
mid_y = (min(all_y) + max(all_y)) / 2
max_range = max(max(all_x) - min(all_x), max(all_y) - min(all_y))
scale = 100.0 / max_range

def to_blender(x, y):
    bx = (x - mid_x) * scale
    by = (y - mid_y) * scale
    return (round(bx, 2), round(by, 2))

TOLERANCE = 0.3

class UnionFind:
    def __init__(self):
        self.parent = {}
        self.rank = {}
    
    def find(self, x):
        if x not in self.parent:
            self.parent[x] = x
            self.rank[x] = 0
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]
    
    def union(self, x, y):
        rx, ry = self.find(x), self.find(y)
        if rx == ry:
            return
        if self.rank[rx] < self.rank[ry]:
            rx, ry = ry, rx
        self.parent[ry] = rx
        if self.rank[rx] == self.rank[ry]:
            self.rank[rx] += 1

uf = UnionFind()

point_to_key = {}
key_counter = 0

def get_point_key(bx, by):
    global key_counter
    grid_x = round(bx / TOLERANCE) * TOLERANCE
    grid_y = round(by / TOLERANCE) * TOLERANCE
    grid_key = (grid_x, grid_y)
    if grid_key in point_to_key:
        return point_to_key[grid_key]
    point_to_key[grid_key] = key_counter
    key_counter += 1
    return point_to_key[grid_key]

blender_points = {}

for seg in segments:
    x1, y1, x2, y2, length = seg
    b1 = to_blender(x1, y1)
    b2 = to_blender(x2, y2)
    k1 = get_point_key(b1[0], b1[1])
    k2 = get_point_key(b2[0], b2[1])
    blender_points[k1] = b1
    blender_points[k2] = b2
    uf.union(k1, k2)

adj = defaultdict(list)
for i, seg in enumerate(segments):
    x1, y1, x2, y2, length = seg
    b1 = to_blender(x1, y1)
    b2 = to_blender(x2, y2)
    k1 = get_point_key(b1[0], b1[1])
    k2 = get_point_key(b2[0], b2[1])
    adj[k1].append((k2, i))
    adj[k2].append((k1, i))

visited_edges = set()
paths = []

for start_key in adj:
    if len(adj[start_key]) == 1:
        neighbor, edge_idx = adj[start_key][0]
        if edge_idx not in visited_edges:
            path = [start_key]
            visited_edges.add(edge_idx)
            current = neighbor
            while True:
                path.append(current)
                next_found = False
                for nxt, eidx in adj[current]:
                    if eidx not in visited_edges:
                        visited_edges.add(eidx)
                        current = nxt
                        next_found = True
                        break
                if not next_found:
                    break
            paths.append(path)

for start_key in adj:
    for neighbor, edge_idx in adj[start_key]:
        if edge_idx not in visited_edges:
            path = [start_key]
            visited_edges.add(edge_idx)
            current = neighbor
            while True:
                path.append(current)
                next_found = False
                for nxt, eidx in adj[current]:
                    if eidx not in visited_edges:
                        visited_edges.add(eidx)
                        current = nxt
                        next_found = True
                        break
                if not next_found:
                    break
            paths.append(path)

result = {
    "paths": [],
    "stats": {
        "total_segments": len(segments),
        "total_paths": len(paths),
        "total_points": len(blender_points)
    }
}

for path in paths:
    coords = []
    for k in path:
        if k in blender_points:
            coords.append(list(blender_points[k]))
    if len(coords) >= 2:
        result["paths"].append(coords)

with open(r"C:\Users\Administrator\Desktop\bishe\cad_paths.json", "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False)

print(f"线段总数: {len(segments)}")
print(f"连续路径数: {len(paths)}")
print(f"端点数: {len(blender_points)}")
print(f"路径长度分布:")
lens = [len(p) for p in paths]
for threshold in [2, 3, 5, 10, 20, 50]:
    count = sum(1 for l in lens if l >= threshold)
    print(f"  >= {threshold}个点: {count}条路径")
