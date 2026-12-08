import * as Cesium from "cesium";
// console.log("Cesium:", Cesium);
// console.log("Cesium3DTileset:", Cesium.Cesium3DTileset);
// console.log("fromUrl:", Cesium.Cesium3DTileset?.fromUrl);

export async function loadModel(viewer, url, callback) {
  if (!viewer) {
    console.error("Viewer is not initialized");
    return;
  }

  try {
    const tileset = new Cesium.Cesium3DTileset({
      url: url,
    });
    viewer.scene.primitives.add(tileset);
    await tileset.readyPromise;
    await viewer.zoomTo(tileset);

    // 逐步测试变换
    let heightOffset = 0; // 先保持默认高度
    let scale = 1; // 先使用 1 倍缩放，避免过大

    const boundingSphere = tileset.boundingSphere;
    const cartographic = Cesium.Cartographic.fromCartesian(
      boundingSphere.center
    );
    const surface = Cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      0.0
    );
    const m = Cesium.Transforms.eastNorthUpToFixedFrame(surface);

    const offset = Cesium.Cartesian3.fromRadians(
      cartographic.longitude,
      cartographic.latitude,
      heightOffset
    );
    const translation = Cesium.Cartesian3.subtract(
      offset,
      surface,
      new Cesium.Cartesian3()
    );

    tileset.modelMatrix = Cesium.Matrix4.fromTranslation(translation);

    if (scale !== 1) {
      const _scale = Cesium.Matrix4.fromUniformScale(scale);
      Cesium.Matrix4.multiply(m, _scale, m);
    }

    tileset._root.transform = m;

    if (callback && typeof callback === "function") {
      callback(tileset);
    }
  } catch (error) {
    console.error("Failed to load tileset:", error);
  }
}

//   try {
//     const tileset = new Cesium.Cesium3DTileset({
//       url: url,
//     });
//     viewer.scene.primitives.add(tileset);
//     await tileset.readyPromise; // 等待 tileset 加载完成
//     await viewer.zoomTo(tileset);

//     let heightOffset = 0;
//     let scale = 40;

//     const boundingSphere = tileset.boundingSphere;
//     const cartographic = Cesium.Cartographic.fromCartesian(
//       boundingSphere.center
//     );
//     const surface = Cesium.Cartesian3.fromRadians(
//       cartographic.longitude,
//       cartographic.latitude,
//       0.0
//     );
//     const m = Cesium.Transforms.eastNorthUpToFixedFrame(surface);

//     const offset = Cesium.Cartographic.fromRadians(
//       cartographic.longitude,
//       cartographic.latitude,
//       heightOffset
//     );
//     const translation = Cesium.Cartesian3.subtract(
//       offset,
//       surface,
//       new Cesium.Cartesian3()
//     );

//     tileset.modelMatrix = Cesium.Matrix4.fromTranslation(translation);

//     if (scale) {
//       const _scale = Cesium.Matrix4.fromUniformScale(scale);
//       Cesium.Matrix4.multiply(m, _scale, m);
//     }

//     tileset._root.transform = m;

//     if (callback && typeof callback === "function") {
//       callback(tileset);
//     }
//   } catch (error) {
//     console.error("Failed to load tileset:", error);
//   }
// }

// function load3dtiles(viewer, url, success) {
//     if(!url) {
//         alert("缺少模型地址");
//         return;
//     }
//     let tp = viewer.scene.primitives.add(
//         new Cesium.Cesium3DTileset({
//             maximumScreenSpaceError: 1,
//             url: url
//         })
//     );
//     tp.readyPromise.then(function (tileset) {
//         if (success) success(tileset);
//     })
// }

// const tx = 0;
// const ty = 0;
// const tz = 0;
// const rx = 0;
// const ry = 0;
// const rz = 0;
// const scale = 1.3;
// function update3dtiles(tileset) {
//     const cartographic = Cesium.Cartographic.fromCartesian(tileset.boundingSphere.center);
//     const surface = Cesium.Cartesian3.fromRadians(cartographic.longitude, cartographic.latitude,cartographic.height);
//     const m = Cesium.Transforms.eastNorthUpToFixedFrame(surface);

//     const _tx = tx ? tx : 0;
//     const _ty = ty ? ty : 0;
//     const _tz = tz ? tz : 0;
//     const tempTranslation = new Cesium.Cartesian3(_tx, _ty, _tz);
//     const offset = Cesium.Matrix4.multiplyByPoint(m, tempTranslation, new Cesium.Cartesian3(0,0,0));
//     const translation = Cesium.Cartesian3.subtract(offset, surface, new Cesium.Cartesian3());
//     tileset.modelMatrix = Cesium.Matrix4.fromTranslation(translation);

//     if(rx) {
//         const mx = Cesium.Matrix3.fromRotationX((Cesium.Math.toRadians(rx)));
//         const rotate = Cesium.Matrix4.fromRotationTranslation(mx);
//         Cesium.Matrix4.multiply(m, rotate, m);
//     }

//     if(ry) {
//         const my = Cesium.Matrix3.fromRotationX((Cesium.Math.toRadians(ry)));
//         const rotate = Cesium.Matrix4.fromRotationTranslation(my);
//         Cesium.Matrix4.multiply(m, rotate, m);
//     }

//     if(rz) {
//         const mz = Cesium.Matrix3.fromRotationX((Cesium.Math.toRadians(rz)));
//         const rotate = Cesium.Matrix4.fromRotationTranslation(mz);
//         Cesium.Matrix4.multiply(m, rotate, m);
//     }

// if (scale) {
//     const _scale = Cesium.Matrix4.fromUniformScale(scale);
//     Cesium.Matrix4.multiply(matchMedia, _scale, m);
// }

// tileset._root.transform = m;
// }

// export {
//     load3dtiles,
//     update3dtiles
// }
