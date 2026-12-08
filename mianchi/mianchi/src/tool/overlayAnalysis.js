import * as Cesium from "cesium";
import * as turf from "@turf/turf";

export function startOverlayAnalysis(viewer) {
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  let firstPolygon = null;
  let secondPolygon = null;
  let intersectionPolygon = null;
  const firstPositions = [];
  const secondPositions = [];
  let isDrawingFirst = true; // 标记当前绘制的是第一个多边形

  // 转换为 GeoJSON 格式以供 Turf.js 使用
  const toGeoJSONPolygon = (positions) => {
    const coords = positions.map((pos) => {
      const cartographic = Cesium.Cartographic.fromCartesian(pos);
      return [
        Cesium.Math.toDegrees(cartographic.longitude),
        Cesium.Math.toDegrees(cartographic.latitude),
      ];
    });
    coords.push(coords[0]); // 闭合多边形
    return turf.polygon([coords]);
  };

  // 创建多边形实体
  const createPolygonEntity = (positions, color, id) => {
    return viewer.entities.add({
      id,
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(positions),
        material: color,
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    });
  };

  // 计算并显示交集
  const computeIntersection = () => {
    if (firstPositions.length < 3 || secondPositions.length < 3) return;

    const poly1 = toGeoJSONPolygon(firstPositions);
    const poly2 = toGeoJSONPolygon(secondPositions);
    const intersection = turf.intersect(poly1, poly2);

    if (intersection) {
      const coords = intersection.geometry.coordinates[0];
      const positions = coords.map(([lng, lat]) =>
        Cesium.Cartesian3.fromDegrees(lng, lat)
      );
      intersectionPolygon = createPolygonEntity(
        positions,
        Cesium.Color.GREEN.withAlpha(0.5),
        "intersection"
      );
    }
  };

  // 左键点击添加顶点
  handler.setInputAction((click) => {
    const cartesian = viewer.camera.pickEllipsoid(
      click.position,
      viewer.scene.globe.ellipsoid
    );
    if (!cartesian) return;

    if (isDrawingFirst) {
      firstPositions.push(cartesian);
      if (firstPositions.length >= 3 && firstPolygon) {
        viewer.entities.remove(firstPolygon);
      }
      if (firstPositions.length >= 3) {
        firstPolygon = createPolygonEntity(
          firstPositions,
          Cesium.Color.RED.withAlpha(0.4),
          "first"
        );
      }
    } else {
      secondPositions.push(cartesian);
      if (secondPositions.length >= 3 && secondPolygon) {
        viewer.entities.remove(secondPolygon);
      }
      if (secondPositions.length >= 3) {
        secondPolygon = createPolygonEntity(
          secondPositions,
          Cesium.Color.BLUE.withAlpha(0.4),
          "second"
        );
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // 双击结束当前多边形绘制
  handler.setInputAction(() => {
    if (isDrawingFirst && firstPositions.length >= 3) {
      isDrawingFirst = false;
    } else if (!isDrawingFirst && secondPositions.length >= 3) {
      computeIntersection();
      handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
      handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
    }
  }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

  return {
    clear: () => {
      if (firstPolygon) viewer.entities.remove(firstPolygon);
      if (secondPolygon) viewer.entities.remove(secondPolygon);
      if (intersectionPolygon) viewer.entities.remove(intersectionPolygon);
      firstPositions.length = 0;
      secondPositions.length = 0;
      isDrawingFirst = true;
      handler.destroy();
    },
  };
}
