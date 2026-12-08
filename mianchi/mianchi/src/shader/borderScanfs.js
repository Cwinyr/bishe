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

    }
`;
const fs = /*glsl*/ `

void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
    vec3 positionMC = fsInput.attributes.positionMC;
    // 后处理
    if(u_isScan){
    float iTimeScan = abs(fract(czm_frameNumber / 1200.) * 2. - 1.);
    float range = mix(u_min, u_max, iTimeScan);
    bool isScan = (positionMC.x < range && positionMC.x > range - u_scanWidth) || (positionMC.y < range && positionMC.y > range - u_scanWidth);
    if (isScan) {
       material.diffuse = vec3(1.,1.,1.);
    }else{
    discard;
    }}

    else{
        discard;
    }

}
`;

export default {
  fs,
  vs,
};
