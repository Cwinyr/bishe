import * as Cesium from "cesium";

class ClipGeologyModels {
  constructor(options) {
    this.tilesets = options?.tilesets || [];
    this.clipLabels = options?.clipLabels || [];
    this.planesList = [];
    this.pickList = [];
    this.viewer = options.viewer;
    this.handler = new Cesium.ScreenSpaceEventHandler(this.viewer.canvas);
    this.addPolygon = [];
    this.movePosition = [];
    this.moveEntity = null;
    this.positions = [];
    this.polygonEntity = null;
    this.pointEntities = [];
    this.wallEntitys = [];
    this.colorMateria = {};
    this.count = 8;
    this.IO = false;
  }

  setClipLabels(clipLabels) {
    this.clipLabels = clipLabels;
    this.tilesets = this.tilesets.filter((t) =>
      this.clipLabels.includes(t.Label)
    );
  }

  clipStart(pointList) {
    this.pointList = pointList;
    for (const tiles of this.tilesets) {
      this.planesList = [];
      for (let i = 0; i < this.pointList.length - 1; i++) {
        const pointA = this.pointList[i];
        const pointB = this.pointList[i + 1];
        const clipPlane = this.getClipPlane(tiles, pointA, pointB);
        this.planesList.push(clipPlane);
      }
      const clipPlane = this.getClipPlane(
        tiles,
        this.pointList[this.pointList.length - 1],
        this.pointList[0]
      );
      this.planesList.push(clipPlane);
      const PlaneCollection = new Cesium.ClippingPlaneCollection({
        planes: this.planesList,
        unionClippingRegions: this.IO,
      });
      tiles.clippingPlanes = PlaneCollection;
    }
    this.viewer.scene.requestRender();
  }

  RemoveClip() {
    for (const tiles of this.tilesets) {
      if (tiles.clippingPlanes) {
        tiles.clippingPlanes._planes = [];
      }
    }
    this.viewer.scene.requestRender();
  }

  RemoveWall() {
    this.wallEntitys.forEach((wall) => this.viewer.entities.remove(wall));
    this.wallEntitys = [];
  }

  Destroy() {
    this.RemoveClip();
    this.RemoveWall();
    this.RemoveHandlerListen();
    this.ClearAllPolygon();
    this.positions = [];
    this.pickList = [];
    this.pointEntities.forEach((item) => this.viewer.entities.remove(item));
    this.pointEntities = [];
    if (this.moveEntity) {
      this.viewer.entities.remove(this.moveEntity);
      this.moveEntity = null;
    }
    this.viewer.scene.requestRender();
  }

  SetInsideOROutside(value) {
    this.IO = value;
  }

  AddHandlerListen(value = false) {
    this.IO = value;
    this.Destroy();
    this.handler.setInputAction((movement) => {
      const pick = this.viewer.scene.pickPosition(movement.position);
      if (!pick) return;

      if (this.isConvexPolygon(pick)) {
        this.pickList.push(pick);
        this.positions.push(pick);
        if (this.positions.length === 1) {
          this.polygonEntity = this.viewer.entities.add({
            polygon: {
              hierarchy: new Cesium.CallbackProperty(() => {
                return new Cesium.PolygonHierarchy(
                  this.positions.concat(this.movePosition)
                );
              }, false),
              material: Cesium.Color.fromCssColorString("blue").withAlpha(0.1),
            },
            polyline: {
              positions: new Cesium.CallbackProperty(() => {
                return this.positions
                  .concat(this.movePosition)
                  .concat([this.positions[0]]);
              }, false),
              material: Cesium.Color.fromCssColorString("blue").withAlpha(0.5),
              clampToGround: true,
              width: 3,
            },
          });
        }
        const pointEntity = this.viewer.entities.add({
          position: pick,
          point: {
            pixelSize: 8,
            color: Cesium.Color.fromCssColorString("blue").withAlpha(0.7),
          },
        });
        this.pointEntities.push(pointEntity);
      } else {
        alert("请绘制凸多边形！");
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    this.handler.setInputAction((movement) => {
      this.pointEntities.forEach((item) => this.viewer.entities.remove(item));
      this.pointEntities = [];
      if (this.positions.length >= 3) {
        this.addPolygon.push(this.polygonEntity);
        this.polygonEntity.polygon.hierarchy = this.positions;
        const res = this.calculatePolygonOrientation();
        if (res === "顺时针") {
          this.pickList = this.pickList.reverse();
        }
        const SamplingPointList = this.getSamplingPoint(
          this.pickList.concat([this.pickList[0]])
        );
        const wallPromiseList = SamplingPointList.map((pickList) => {
          const aCrossPromise = this.getCrossAPointsPromise(pickList);
          return this.getCrossAWallPromise(aCrossPromise);
        });
        Promise.all(wallPromiseList).then(() => {
          this.clipStart(this.pickList);
          this.pickList = [];
        });
      } else if (this.polygonEntity) {
        this.viewer.entities.remove(this.polygonEntity);
        this.polygonEntity = null;
      }
      this.positions = [];
      this.movePosition = [];
      if (this.moveEntity) {
        this.viewer.entities.remove(this.moveEntity);
        this.moveEntity = null;
      }
      this.ClearAllPolygon();
      this.handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
      this.handler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
      this.handler.removeInputAction(Cesium.ScreenSpaceEventType.RIGHT_CLICK);
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    this.handler.setInputAction((event) => {
      const pick = this.viewer.scene.pickPosition(event.endPosition);
      if (pick) {
        if (this.moveEntity) {
          this.viewer.entities.remove(this.moveEntity);
        }
        this.movePosition = [pick];
        this.moveEntity = this.viewer.entities.add({
          position: pick,
          point: {
            pixelSize: 8,
            color: Cesium.Color.fromCssColorString("blue").withAlpha(0.7),
          },
        });
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  RemoveHandlerListen() {
    this.handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
    this.handler.removeInputAction(Cesium.ScreenSpaceEventType.RIGHT_CLICK);
    this.handler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  ClearAllPolygon() {
    this.addPolygon.forEach((item) => this.viewer.entities.remove(item));
    this.addPolygon = [];
  }

  addWall(wallList) {
    for (let key1 in wallList) {
      let Geology = wallList[key1];
      let positionList = [];
      let maximumHeightsList = [];
      let minimumHeightsList = [];

      for (let key2 in Geology) {
        let point = Geology[key2];
        positionList.push(point.lng, point.lat);
        maximumHeightsList.push(point.maxHeight);
        minimumHeightsList.push(point.minHeight);
      }
      let color = Cesium.Color.fromRandom({ alpha: 0.7 });
      if (key1 in this.colorMateria) {
        color = this.colorMateria[key1];
      } else {
        this.colorMateria[key1] = color;
      }
      let wall = this.viewer.entities.add({
        wall: {
          positions: Cesium.Cartesian3.fromDegreesArray(positionList),
          maximumHeights: maximumHeightsList,
          minimumHeights: minimumHeightsList,
          material: color,
        },
      });
      this.wallEntitys.push(wall);
    }
  }

  getSamplingPoint(pointList) {
    const SamplingPointLists = [];
    for (let i = 0; i < pointList.length - 1; i++) {
      const start = pointList[i];
      const end = pointList[i + 1];
      const SamplingPointList = [];
      for (let j = 0; j < this.count; j++) {
        const clipPoint = Cesium.Cartesian3.lerp(
          start,
          end,
          j / this.count,
          new Cesium.Cartesian3()
        );
        SamplingPointList.push(clipPoint);
      }
      SamplingPointList.push(end);
      SamplingPointLists.push(SamplingPointList);
    }
    return SamplingPointLists;
  }

  getCrossAWallPromise(aCrossPromise) {
    return Promise.all(aCrossPromise).then((crossResults) => {
      const wallList = {};
      for (let i = 0; i < crossResults.length; i += 2) {
        const maxCressResults = crossResults[i];
        maxCressResults.forEach((crossPositon) => {
          const Label = crossPositon?.object?.primitive?.Label;
          const pnt = Cesium.Cartographic.fromCartesian(crossPositon.position);
          if (Label && this.clipLabels.includes(Label)) {
            if (!(Label in wallList)) wallList[Label] = {};
            wallList[Label][i.toString()] = {
              lng: Cesium.Math.toDegrees(pnt.longitude),
              lat: Cesium.Math.toDegrees(pnt.latitude),
              maxHeight: pnt.height,
              minHeight: null,
            };
          }
        });
        const minCressResults = crossResults[i + 1];
        minCressResults.forEach((crossPositon) => {
          const Label = crossPositon?.object?.primitive?.Label;
          const pnt = Cesium.Cartographic.fromCartesian(crossPositon.position);
          if (Label && this.clipLabels.includes(Label)) {
            if (!(Label in wallList)) wallList[Label] = {};
            if (i.toString() in wallList[Label]) {
              wallList[Label][i.toString()].minHeight = pnt.height;
            }
          }
        });
      }
      this.addWall(wallList);
    });
  }

  getCrossAPointsPromise(positions) {
    const allPromise = [];
    positions.forEach((position) => {
      const pnt = Cesium.Cartographic.fromCartesian(position);
      const startP = Cesium.Cartesian3.fromRadians(
        pnt.longitude,
        pnt.latitude,
        3000
      );
      const endP = Cesium.Cartesian3.fromRadians(
        pnt.longitude,
        pnt.latitude,
        -2300
      );
      const directionS = Cesium.Cartesian3.normalize(
        Cesium.Cartesian3.subtract(endP, startP, new Cesium.Cartesian3()),
        new Cesium.Cartesian3()
      );
      const directionE = Cesium.Cartesian3.normalize(
        Cesium.Cartesian3.subtract(startP, endP, new Cesium.Cartesian3()),
        new Cesium.Cartesian3()
      );
      const rayS = new Cesium.Ray(startP, directionS);
      const rayE = new Cesium.Ray(endP, directionE);
      const resultsS = this.viewer.scene.drillPickFromRayMostDetailed(
        rayS,
        20,
        []
      );
      const resultsE = this.viewer.scene.drillPickFromRayMostDetailed(
        rayE,
        20,
        []
      );
      allPromise.push(resultsS, resultsE);
    });
    return allPromise;
  }

  getClipPlane(tiles, pointA, pointB) {
    const inverseTransform = this.getInverseTransform(tiles);
    const PList = [this.cart3ToWGS(pointA), this.cart3ToWGS(pointB)];
    return this.IO
      ? this.createPlane(PList[1], PList[0], inverseTransform)
      : this.createPlane(PList[0], PList[1], inverseTransform);
  }

  getInverseTransform(tileSet) {
    let transform;
    if (
      tileSet.modelMatrix &&
      !tileSet.modelMatrix.equals(Cesium.Matrix4.IDENTITY)
    ) {
      transform = tileSet.modelMatrix;
    } else {
      transform = Cesium.Transforms.eastNorthUpToFixedFrame(
        Cesium.Cartesian3.fromDegrees(111.7, 34.8, 0)
      );
    }
    return Cesium.Matrix4.inverseTransformation(
      transform,
      new Cesium.Matrix4()
    );
  }

  cart3ToWGS(cart3) {
    return {
      lat: Cesium.Math.toDegrees(
        Cesium.Cartographic.fromCartesian(cart3).latitude
      ),
      lng: Cesium.Math.toDegrees(
        Cesium.Cartographic.fromCartesian(cart3).longitude
      ),
    };
  }

  createPlane(p1, p2, inverseTransform) {
    const p1C3 = Cesium.Matrix4.multiplyByPoint(
      inverseTransform,
      Cesium.Cartesian3.fromDegrees(p1.lng, p1.lat),
      new Cesium.Cartesian3()
    );
    const p2C3 = Cesium.Matrix4.multiplyByPoint(
      inverseTransform,
      Cesium.Cartesian3.fromDegrees(p2.lng, p2.lat),
      new Cesium.Cartesian3()
    );
    const up = new Cesium.Cartesian3(0, 0, 10);
    const right = Cesium.Cartesian3.subtract(
      p2C3,
      p1C3,
      new Cesium.Cartesian3()
    );
    let normal = Cesium.Cartesian3.cross(right, up, new Cesium.Cartesian3());
    normal = Cesium.Cartesian3.normalize(normal, normal);
    const planeTmp = Cesium.Plane.fromPointNormal(p1C3, normal);
    return Cesium.ClippingPlane.fromPlane(planeTmp);
  }

  calculatePolygonOrientation() {
    const pointList = this.pickList.map((point) => [
      Cesium.Math.toDegrees(Cesium.Cartographic.fromCartesian(point).latitude),
      Cesium.Math.toDegrees(Cesium.Cartographic.fromCartesian(point).longitude),
    ]);
    let area = 0;
    const numPoints = pointList.length;
    for (let i = 0; i < numPoints; i++) {
      const x1 = pointList[i][0];
      const y1 = pointList[i][1];
      const x2 = pointList[(i + 1) % numPoints][0];
      const y2 = pointList[(i + 1) % numPoints][1];
      area += x1 * y2 - x2 * y1;
    }
    return area > 0 ? "顺时针" : area < 0 ? "逆时针" : "无法确定";
  }

  isConvexPolygon(pick) {
    let pointList = this.pickList.map((point) => [
      Cesium.Math.toDegrees(Cesium.Cartographic.fromCartesian(point).latitude),
      Cesium.Math.toDegrees(Cesium.Cartographic.fromCartesian(point).longitude),
    ]);
    if (pick) {
      pointList.push([
        Cesium.Math.toDegrees(Cesium.Cartographic.fromCartesian(pick).latitude),
        Cesium.Math.toDegrees(
          Cesium.Cartographic.fromCartesian(pick).longitude
        ),
      ]);
    }
    if (pointList.length < 3) return true;
    const n = pointList.length;
    let sign = 0;
    for (let i = 0; i < n; i++) {
      const p1 = pointList[i];
      const p2 = pointList[(i + 1) % n];
      const p3 = pointList[(i + 2) % n];
      const crossProduct =
        (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0]);
      if (crossProduct === 0) continue;
      if (sign === 0) sign = Math.sign(crossProduct);
      else if (sign !== Math.sign(crossProduct)) return false;
    }
    return true;
  }
}

export default ClipGeologyModels;
