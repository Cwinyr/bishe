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
       float czm_height=positionMC.z-u_BaseHeight;
       float czm_h=clamp(czm_height/u_MaxHeight,0.0,1.0);
       vec3 col=vec3(0.0,0.5,0.8);
       float speed=0.8;
       float iTime=abs(fract(czm_frameNumber*speed/120.0)*2.-1.);
       float light_width=0.01*u_LightWidth;
       float czm_diff = step(light_width, abs(czm_h - iTime));
       col += (col *(1.0 - czm_diff)*3.0);
    //    material.diffuse += (material.diffuse * (1.0 - czm_diff)*3.0);
    //    if(czm_h>0.5 && czm_h<0.51){\
    //     col*=3.;
    //    }
    vec3 positionEC=fsInput.attributes.positionEC;
    vec3 normalEC=fsInput.attributes.normalEC;
    vec3 posToEC = normalize(-positionEC);
    vec3 reflectDirection=reflect(posToEC, normalEC);
    vec2 uv=vec2(reflectDirection.x,reflectDirection.z);
    vec3 reflectImg=texture2D(u_envTexture,uv).rgb;
    col=mix(col,reflectImg,u_envRate);
    col*=czm_h;
    material.diffuse = col;
    }
`;

export default {
  fs,
  vs,
};
