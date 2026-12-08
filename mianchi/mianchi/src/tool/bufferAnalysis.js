import * as Cesium from "cesium";
export function startBufferAnalysis(viewer, radius = 1000) {
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  let bufferPrimitive = null;

  const createBuffer = (position) => {
    bufferPrimitive = viewer.scene.primitives.add(
      new Cesium.Primitive({
        geometryInstances: new Cesium.GeometryInstance({
          geometry: new Cesium.EllipseGeometry({
            center: position,
            semiMajorAxis: radius,
            semiMinorAxis: radius,
          }),
        }),
        appearance: new Cesium.MaterialAppearance({
          material: Cesium.Material.fromType("Color", {
            color: Cesium.Color.YELLOW.withAlpha(0.3),
          }),
        }),
      })
    );
  };

  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (cartesian) {
      createBuffer(cartesian);
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  return {
    clear: () => {
      if (bufferPrimitive) {
        viewer.scene.primitives.remove(bufferPrimitive);
        bufferPrimitive = null;
      }
      handler.destroy();
    },
  };
}
