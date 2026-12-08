import * as Cesium from "cesium";
export function startPointAnnotation(viewer) {
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  let pointEntity = null;

  const addPoint = (position) => {
    pointEntity = viewer.entities.add({
      position: position,
      point: {
        pixelSize: 10,
        color: Cesium.Color.BLUE,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      label: {
        text: "Point",
        font: "14px sans-serif",
        pixelOffset: new Cesium.Cartesian2(0, -20),
      },
    });
  };

  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (cartesian) {
      addPoint(cartesian);
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  return {
    clear: () => {
      if (pointEntity) {
        viewer.entities.remove(pointEntity);
        pointEntity = null;
      }
      handler.destroy();
    },
  };
}
