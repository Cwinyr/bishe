import * as Cesium from "cesium";

const createMaterial = (color, glowPower, taperPower) => {
  color = Cesium.defaultValue(color, Cesium.Color.ORANGERED);
  glowPower = Cesium.defaultValue(glowPower, 0.25);
  taperPower = Cesium.defaultValue(taperPower, 1.0);
  const appearanceFlowLine = new Cesium.PolylineMaterialAppearance({
    material: new Cesium.Material({
      fabric: {
        uniforms: {
          u_color: color,
          glowPower: glowPower,
          taperPower: taperPower,
        },
        //着色器实现摘抄自PolylineGlowMaterialProperty
        source: /*glsl*/ `
        uniform vec4 u_color;
        uniform float glowPower;
        uniform float taperPower;
        
        czm_material czm_getMaterial(czm_materialInput materialInput)
        {
            czm_material material = czm_getDefaultMaterial(materialInput);
        
            vec2 st = materialInput.st;
            float glow = glowPower / abs(st.t - 0.5) - (glowPower / 0.5);
        
            if (taperPower <= 0.99999) {
                glow *= min(1.0, taperPower / (0.5 - st.s * 0.5) - (taperPower / 0.5));
            }
        
            vec4 fragColor;
            fragColor.rgb = max(vec3(glow - 1.0 + u_color.rgb), u_color.rgb);
            fragColor.a = clamp(0.0, 1.0, glow) * u_color.a;
            fragColor = czm_gammaCorrect(fragColor);
        
            material.emission = fragColor.rgb;
            material.alpha = fragColor.a;
        
            return material;
        }
            `,
      },
      translucent: true,
    }),
  });
  return appearanceFlowLine;
};

export default createMaterial;
