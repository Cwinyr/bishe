
import bpy
import math
from mathutils import Vector

# 清空场景
def clear_scene():
    for obj in bpy.data.objects:
        obj.select_set(True)
    bpy.ops.object.delete()
    for mesh in bpy.data.meshes:
        bpy.data.meshes.remove(mesh)
    for mat in bpy.data.materials:
        bpy.data.materials.remove(mat)

# 创建材质
def create_material(name, color, metallic=0.0, roughness=0.5):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat

# 创建管道（圆柱体）
def create_pipe(start, end, diameter, material):
    direction = Vector(end) - Vector(start)
    length = direction.length
    
    bpy.ops.mesh.primitive_cylinder_add(
        radius=diameter/2,
        depth=length,
        location=(0, 0, 0)
    )
    pipe = bpy.context.active_object
    
    # 旋转定位
    mid_point = (Vector(start) + Vector(end)) / 2
    pipe.location = mid_point
    
    # 计算旋转角度
    up = Vector((0, 0, 1))
    direction.normalize()
    quat = up.rotation_difference(direction)
    pipe.rotation_euler = quat.to_euler()
    
    # 应用材质
    if pipe.data.materials:
        pipe.data.materials[0] = material
    else:
        pipe.data.materials.append(material)
    
    return pipe

# 创建节点（球体）
def create_node(location, radius, material, node_type="JUNCTION"):
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=radius,
        location=location
    )
    node = bpy.context.active_object
    
    # 应用材质
    if node.data.materials:
        node.data.materials[0] = material
    else:
        node.data.materials.append(material)
    
    # 添加标签
    bpy.ops.object.text_add(location=(location[0], location[1], location[2] + radius + 0.2))
    text = bpy.context.active_object
    text.data.body = node_type
    text.data.align_x = 'CENTER'
    text.scale = (0.3, 0.3, 0.3)
    
    return node

# 主程序
def main():
    clear_scene()
    
    # 管网数据（来自network.json）
    network_data = {
        "nodes": [
            {"name": "J1", "x": 117.1443, "y": 34.2145, "elevation": 50.0, "type": "JUNCTION"},
            {"name": "J2", "x": 117.14435, "y": 34.21455, "elevation": 49.5, "type": "JUNCTION"},
            {"name": "J3", "x": 117.1444, "y": 34.2146, "elevation": 49.0, "type": "JUNCTION"},
            {"name": "J4", "x": 117.14445, "y": 34.21465, "elevation": 48.5, "type": "JUNCTION"},
            {"name": "J5", "x": 117.1445, "y": 34.2147, "elevation": 48.0, "type": "JUNCTION"},
            {"name": "O1", "x": 117.145, "y": 34.215, "elevation": 45.0, "type": "OUTFALL"}
        ],
        "conduits": [
            {"fromNode": "J1", "toNode": "J2", "diameter": 0.8},
            {"fromNode": "J2", "toNode": "J3", "diameter": 0.9},
            {"fromNode": "J3", "toNode": "J4", "diameter": 1.0},
            {"fromNode": "J4", "toNode": "J5", "diameter": 1.0},
            {"fromNode": "J5", "toNode": "O1", "diameter": 1.2}
        ]
    }
    
    # 缩放因子（将经纬度坐标转换为Blender合适的大小）
    scale_factor = 100000
    z_scale = 1
    
    # 创建材质
    pipe_mat = create_material("PipeMaterial", (0.2, 0.4, 0.8), metallic=0.3, roughness=0.4)
    junction_mat = create_material("JunctionMaterial", (0.8, 0.4, 0.2), metallic=0.2, roughness=0.6)
    outfall_mat = create_material("OutfallMaterial", (0.2, 0.8, 0.2), metallic=0.1, roughness=0.8)
    
    # 处理节点位置（去偏移，方便显示）
    node_dict = {}
    first_node = network_data["nodes"][0]
    base_x = first_node["x"]
    base_y = first_node["y"]
    base_z = first_node["elevation"]
    
    for node in network_data["nodes"]:
        x = (node["x"] - base_x) * scale_factor
        y = (node["y"] - base_y) * scale_factor
        z = (node["elevation"] - base_z) * z_scale
        node_dict[node["name"]] = (x, y, z)
        
        # 创建节点
        if node["type"] == "OUTFALL":
            create_node((x, y, z), 0.3, outfall_mat, node_type=node["name"])
        else:
            create_node((x, y, z), 0.2, junction_mat, node_type=node["name"])
    
    # 创建管道
    for conduit in network_data["conduits"]:
        start = node_dict[conduit["fromNode"]]
        end = node_dict[conduit["toNode"]]
        create_pipe(start, end, conduit["diameter"], pipe_mat)
    
    print("管网3D模型创建完成！")

# 执行
if __name__ == "__main__":
    main()
