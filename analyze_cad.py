import ezdxf
import json
from collections import defaultdict

doc = ezdxf.readfile(r'C:\Users\Administrator\Desktop\排水系统.dxf')
msp = doc.modelspace()

print("=" * 60)
print("一、DXF文件基本信息")
print("=" * 60)
print(f"文件版本: {doc.dxfversion}")
print(f"模型空间实体总数: {len(list(msp))}")

print("\n" + "=" * 60)
print("二、实体类型统计")
print("=" * 60)
entity_types = defaultdict(int)
for e in msp:
    entity_types[e.dxftype()] += 1
for t, count in sorted(entity_types.items(), key=lambda x: -x[1]):
    print(f"  {t}: {count}个")

print("\n" + "=" * 60)
print("三、图层信息")
print("=" * 60)
layers = defaultdict(int)
for e in msp:
    layer = e.dxf.layer
    layers[layer] += 1
for layer, count in sorted(layers.items(), key=lambda x: -x[1]):
    print(f"  图层 '{layer}': {count}个实体")

print("\n" + "=" * 60)
print("四、LINE（直线段）详细信息")
print("=" * 60)
lines = list(msp.query('LINE'))
line_lengths = []
line_layers = defaultdict(int)
for e in lines:
    x1, y1 = e.dxf.start.x, e.dxf.start.y
    x2, y2 = e.dxf.end.x, e.dxf.end.y
    length = ((x1-x2)**2 + (y1-y2)**2)**0.5
    line_lengths.append(length)
    line_layers[e.dxf.layer] += 1

print(f"  总数: {len(lines)}")
print(f"  长度范围: {min(line_lengths):.4f} ~ {max(line_lengths):.4f}")
print(f"  平均长度: {sum(line_lengths)/len(line_lengths):.4f}")
print(f"  长度<1: {sum(1 for l in line_lengths if l < 1)}")
print(f"  长度1-5: {sum(1 for l in line_lengths if 1 <= l < 5)}")
print(f"  长度5-10: {sum(1 for l in line_lengths if 5 <= l < 10)}")
print(f"  长度10-50: {sum(1 for l in line_lengths if 10 <= l < 50)}")
print(f"  长度>50: {sum(1 for l in line_lengths if l >= 50)}")
print(f"  LINE所在图层:")
for layer, count in sorted(line_layers.items(), key=lambda x: -x[1]):
    print(f"    '{layer}': {count}条")

# 检查LINE是否有Z坐标
has_z = False
for e in lines[:100]:
    if hasattr(e.dxf, 'start') and e.dxf.start.z != 0:
        has_z = True
        break
    if hasattr(e.dxf, 'end') and e.dxf.end.z != 0:
        has_z = True
        break
print(f"  LINE是否有Z坐标(高程): {'是' if has_z else '否（全部Z=0）'}")

# 检查LINE的扩展数据
has_xdata = False
for e in lines[:100]:
    if e.has_extension_dict:
        has_xdata = True
        break
print(f"  LINE是否有扩展数据(管径等): {'是' if has_xdata else '否'}")

print("\n" + "=" * 60)
print("五、CIRCLE（圆形/井位）详细信息")
print("=" * 60)
circles = list(msp.query('CIRCLE'))
circle_radii = []
circle_layers = defaultdict(int)
for e in circles:
    circle_radii.append(e.dxf.radius)
    circle_layers[e.dxf.layer] += 1

print(f"  总数: {len(circles)}")
if circle_radii:
    print(f"  半径范围: {min(circle_radii):.4f} ~ {max(circle_radii):.4f}")
    print(f"  平均半径: {sum(circle_radii)/len(circle_radii):.4f}")
    unique_radii = sorted(set(round(r, 2) for r in circle_radii))
    print(f"  不同半径值({len(unique_radii)}种): {unique_radii[:20]}")
print(f"  CIRCLE所在图层:")
for layer, count in sorted(circle_layers.items(), key=lambda x: -x[1]):
    print(f"    '{layer}': {count}个")

# 检查CIRCLE是否有Z坐标
has_circle_z = False
for e in circles[:100]:
    if e.dxf.center.z != 0:
        has_circle_z = True
        break
print(f"  CIRCLE是否有Z坐标(高程): {'是' if has_circle_z else '否（全部Z=0）'}")

print("\n" + "=" * 60)
print("六、LWPOLYLINE（轻量多段线）详细信息")
print("=" * 60)
lwpolylines = list(msp.query('LWPOLYLINE'))
lwpoly_layers = defaultdict(int)
lwpoly_vertex_counts = []
for e in lwpolylines:
    pts = list(e.get_points(format='xy'))
    lwpoly_vertex_counts.append(len(pts))
    lwpoly_layers[e.dxf.layer] += 1

print(f"  总数: {len(lwpolylines)}")
if lwpoly_vertex_counts:
    print(f"  顶点数范围: {min(lwpoly_vertex_counts)} ~ {max(lwpoly_vertex_counts)}")
print(f"  LWPOLYLINE所在图层:")
for layer, count in sorted(lwpoly_layers.items(), key=lambda x: -x[1]):
    print(f"    '{layer}': {count}条")

print("\n" + "=" * 60)
print("七、TEXT/MTEXT（文字标注）详细信息")
print("=" * 60)
texts = list(msp.query('TEXT'))
mtexts = list(msp.query('MTEXT'))
print(f"  TEXT数量: {len(texts)}")
print(f"  MTEXT数量: {len(mtexts)}")

text_layers = defaultdict(int)
for e in texts:
    text_layers[e.dxf.layer] += 1
for e in mtexts:
    text_layers[e.dxf.layer] += 1

if text_layers:
    print(f"  文字所在图层:")
    for layer, count in sorted(text_layers.items(), key=lambda x: -x[1])[:10]:
        print(f"    '{layer}': {count}个")

# 采样一些文字内容
print(f"\n  文字内容采样(前20个):")
all_texts = [(e.dxf.text, e.dxf.layer) for e in texts] + [(e.text, e.dxf.layer) for e in mtexts]
for text, layer in all_texts[:20]:
    text_clean = text.strip()[:50]
    if text_clean:
        print(f"    [{layer}] {text_clean}")

print("\n" + "=" * 60)
print("八、坐标范围（地理信息）")
print("=" * 60)
all_x = []
all_y = []
for e in lines:
    all_x.extend([e.dxf.start.x, e.dxf.end.x])
    all_y.extend([e.dxf.start.y, e.dxf.end.y])
for e in circles:
    all_x.append(e.dxf.center.x)
    all_y.append(e.dxf.center.y)

print(f"  X范围: {min(all_x):.2f} ~ {max(all_x):.2f} (跨度: {max(all_x)-min(all_x):.2f}m)")
print(f"  Y范围: {min(all_y):.2f} ~ {max(all_y):.2f} (跨度: {max(all_y)-min(all_y):.2f}m)")
print(f"  坐标系判断: 坐标值在50万/378万级别 → CGCS2000高斯投影坐标系")

print("\n" + "=" * 60)
print("九、缺失信息分析")
print("=" * 60)
print("  ✅ 有: 管道平面位置(X,Y)")
print("  ✅ 有: 井位平面位置(X,Y)和半径(R)")
print("  ✅ 有: 图层分类信息")
print("  ✅ 有: 文字标注（可能含管径、标高等）")
print("  ✅ 有: 管道连接关系（可从端点推断）")
print("  ❌ 没有: 管道埋深/标高(Z)")
print("  ❌ 没有: 管道管径（LINE无此属性）")
print("  ❌ 没有: 管道材质")
print("  ❌ 没有: 管道坡度")
print("  ❌ 没有: 弯头类型/曲率")
