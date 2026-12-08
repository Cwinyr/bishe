import * as Cesium from "cesium";
const createPolylinFlow = (color, speed, lightWidth) => {
  color = Cesium.defaultValue(color, Cesium.Color.ORANGERED);
  speed = Cesium.defaultValue(speed, 1.0);
  lightWidth = Cesium.defaultValue(lightWidth, 0.05);

  const appearance = new Cesium.PolylineMaterialAppearance({
    material: new Cesium.Material({
      fabric: {
        type: "PolylineFlow",
        uniforms: {
          u_Color: color,
          u_Speed: speed,
          u_LightWidth: lightWidth,
        },
        source: /* glsl*/ `
                    uniform vec4 u_Color;
                    uniform float u_Speed;
                    uniform float u_LightWidth;

                    czm_material czm_getMaterial(czm_materialInput materialInput) {
                        czm_material material = czm_getDefaultMaterial(materialInput);
                        float defaultAlpha = 0.1;
                        vec2 uv = materialInput.st;
                        float iTime = (czm_frameNumber/120.)*u_Speed;
                        iTime=fract(iTime);
                        if (uv.s >= iTime && uv.s <= iTime+u_LightWidth) {
                            defaultAlpha = smoothstep(iTime+u_LightWidth,iTime,uv.s);
                        }

                        material.diffuse = u_Color.rgb*3.;
                        material.alpha = defaultAlpha;
                        return material;
                    }
                `,
      },
    }),
  });

  return appearance;
};

export default createPolylinFlow;
