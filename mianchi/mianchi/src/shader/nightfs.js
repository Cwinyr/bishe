/*
 * @Description:
 * @Author: your name
 * @version:
 * @Date: 2024-04-25 16:17:22
 * @LastEditors: your name
 * @LastEditTime: 2024-04-25 17:04:55
 */

const vs = /*glsl*/ `
    // vertexMain就是顶点的main函数 VertexInput是cesium送给你的入参，里面包含了模型的坐标等信息
    // czm_modelVertexOutput是cesium送给你的输出
    void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
        // v_NormalMC是我们要在外面定义的varying变量，我们需要将这个变量传给片元
        v_normalMC=vsInput.attributes.normalMC;
    }
`;
const fs = /*glsl*/ `
// fragmentMain是片元的main函数
// FragmentInput是cesium送的入参，里面包含了模型坐标信息，但是没有法线信息
// czm_modelMaterial 是cesium送过来的输出值，里面包含了颜色，透明度，高光，粗糙度等信息
    void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material){
        // 获取模型坐标positionMC 用于后期计算uv坐标进行贴图
        vec3 positionMC=fsInput.attributes.positionMC;
        // 定义图片的像素大小
        float width=50.;
        float height=50.;
        vec3 col=vec3(0.15,0.15,0.15);
        // 如果法向量和z轴向上的方向向量夹角很小的话，就证明我们的片元已经渲染到了楼顶，给一个固定颜色
        if(dot(normalize(v_normalMC),vec3(.0,.0,1.))>0.9){
        }else{
            // 对于不是在楼顶的片元，进行贴图
            // 计算uv坐标 加上fract,uv坐标的范围变为0-1并且可以实现background-repeat
            float textureX=fract(positionMC.x/width);
            float textureY=fract(positionMC.z/width);
            // 通过texture2D，进行采样 texture2D会返回vec4的变量，所以取前三个分量
            col=texture2D(u_NightTexture,vec2(textureX,textureY)).rgb;
        }
        // material中包含了颜色信息diffuse，透明度信息alpha等
        material.diffuse=col;
    }
`;

export default {
  fs,
  vs,
};
