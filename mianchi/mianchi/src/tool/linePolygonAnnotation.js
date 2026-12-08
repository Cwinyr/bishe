import * as Cesium from "cesium";
export function startLinePolygonAnnotation(viewer) {
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  let polylineEntity = null;
  const positions = [];

  const createLine = () => {
    polylineEntity = viewer.entities.add({
      polyline: {
        positions: positions,
        width: 3,
        material: Cesium.Color.GREEN,
      },
    });
  };

  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (cartesian) {
      positions.push(cartesian);
      if (positions.length >= 2) {
        if (polylineEntity) {
          viewer.entities.remove(polylineEntity);
        }
        createLine();
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  return {
    clear: () => {
      if (polylineEntity) {
        viewer.entities.remove(polylineEntity);
        polylineEntity = null;
      }
      positions.length = 0;
      handler.destroy();
    },
  };
}
