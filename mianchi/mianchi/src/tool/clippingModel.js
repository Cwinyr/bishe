import { ref, reactive } from "vue";
import * as Cesium from "cesium";

class ClippingModel {
  constructor(option) {
    this.viewer = option.viewer;
    this.canvas = option.canvas;
    this.sectionContainer = option.sectionContainer;
    this.cursor = option.cursor;
    this.label = option.label;
    this.isClipping = option.isClipping;
    this.isShowCanvas = option.isShowCanvas;
    this.selectCoal = option.selectCoal;

    this.clippingPlanesList = [];
    this.tileSets = option.tileSets || [];
    this.clippingLineStart = ref(null);
    this.clippingLineEnd = ref(null);
    this.loading = ref(false);
    this.polyline = null;
    this.eventHandler = null;

    this.wallList = {};
    this.colorMaterial = {};
    this.wallEntities = [];

    this.startClipping = this.startClipping.bind(this);
    this.clear = this.clear.bind(this);
    this.drawPolyline = this.drawPolyline.bind(this);
    this.applyClipping = this.applyClipping.bind(this);
    this.addClippingWall = this.addClippingWall.bind(this);
    this.getInverseTransform = this.getInverseTransform.bind(this);
    this.createPlane = this.createPlane.bind(this);
  }

  startClipping() {
    if (!this.tileSets.length) {
      console.error(
        "No geology models loaded. Please load geology models first."
      );
      alert("请先加载地质模型");
      this.loading.value = false;
      return;
    }
    this.clear();
    this.isClipping.value = true;
    this.loading.value = true;
    this.viewer._container.style.cursor = "crosshair";

    if (!this.eventHandler && this.viewer.canvas) {
      this.eventHandler = new Cesium.ScreenSpaceEventHandler(
        this.viewer.canvas
      );
      console.log("EventHandler initialized:", this.eventHandler);
    }

    if (!this.eventHandler) {
      console.error(
        "Cannot initialize eventHandler: viewer.canvas is not ready"
      );
      this.loading.value = false;
      return;
    }

    let positions = [];

    this.eventHandler.setInputAction((movement) => {
      const position = this.viewer.camera.pickEllipsoid(
        movement.endPosition,
        this.viewer.scene.globe.ellipsoid
      );
      console.log("Mouse move position:", position);
      if (!Cesium.defined(position)) return;

      if (positions.length >= 1) {
        if (!this.polyline) {
          this.polyline = this.drawPolyline(positions);
        } else {
          positions[1] = position;
        }
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    this.eventHandler.setInputAction((movement) => {
      const position = this.viewer.camera.pickEllipsoid(
        movement.position,
        this.viewer.scene.globe.ellipsoid
      );
      console.log("Mouse click position:", position);
      if (!Cesium.defined(position)) return;

      if (positions.length === 2) {
        positions[1] = position;
        this.eventHandler.destroy();
        this.eventHandler = null;
        this.clippingLineStart.value = positions[0];
        this.clippingLineEnd.value = positions[1];
        this.applyClipping(positions[0], positions[1]);
        positions = [];
        return;
      }
      positions.push(position);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  drawPolyline(positions) {
    return this.viewer.entities.add({
      polyline: {
        positions: new Cesium.CallbackProperty(() => positions, false),
        width: 3,
        material: Cesium.Color.RED,
        clampToGround: true,
      },
    });
  }

  applyClipping(start, end) {
    console.log("Applying clipping with start:", start, "end:", end);
    this.isShowCanvas.value = true;
    this.loading.value = true;

    this.tileSets.forEach((tileSet) => {
      const inverseTransform = this.getInverseTransform(tileSet);
      const clippingPlane = this.createPlane(start, end, inverseTransform);

      const clippingCollection = new Cesium.ClippingPlaneCollection({
        planes: [clippingPlane],
        edgeWidth: 2.0,
        edgeColor: Cesium.Color.BLACK,
      });
      tileSet.clippingPlanes = clippingCollection;
      this.clippingPlanesList.push(clippingCollection);

      this.addClippingWall(start, end);
    });

    this.loading.value = false;
    this.viewer.scene.forceRender();
  }

  addClippingWall(start, end) {
    const wall = this.viewer.entities.add({
      wall: {
        positions: [start, end],
        minimumHeights: [-1000.0, -1000.0],
        maximumHeights: [3000.0, 3000.0],
        material: Cesium.Color.BLACK.withAlpha(0.1),
        outline: true,
        outlineColor: Cesium.Color.WHITE,
      },
    });
    this.wallEntities.push(wall);
  }

  getInverseTransform(tileSet) {
    let transform;
    const tmp = tileSet.root.transform;
    if ((tmp && tmp.equals(Cesium.Matrix4.IDENTITY)) || !tmp) {
      transform = Cesium.Transforms.eastNorthUpToFixedFrame(
        tileSet.boundingSphere.center
      );
    } else {
      transform = Cesium.Matrix4.fromArray(tileSet.root.transform);
    }
    return Cesium.Matrix4.inverseTransformation(
      transform,
      new Cesium.Matrix4()
    );
  }

  createPlane(p1, p2, inverseTransform) {
    const p1C3 = Cesium.Matrix4.multiplyByPoint(
      inverseTransform,
      p1,
      new Cesium.Cartesian3()
    );
    const p2C3 = Cesium.Matrix4.multiplyByPoint(
      inverseTransform,
      p2,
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

  clear() {
    this.isClipping.value = false;
    this.loading.value = false;
    this.isShowCanvas.value = false;

    if (this.eventHandler) {
      this.eventHandler.removeInputAction(
        Cesium.ScreenSpaceEventType.MOUSE_MOVE
      );
      this.eventHandler.removeInputAction(
        Cesium.ScreenSpaceEventType.LEFT_CLICK
      );
      this.eventHandler = null;
    }

    if (this.polyline) {
      this.viewer.entities.remove(this.polyline);
      this.polyline = null;
    }

    this.wallEntities.forEach((wall) => {
      this.viewer.entities.remove(wall);
    });
    this.wallEntities = [];

    this.clippingPlanesList.forEach((clippingPlanes) => {
      clippingPlanes.removeAll();
    });
    this.clippingPlanesList = [];

    this.tileSets.forEach((tileSet) => {
      if (tileSet.clippingPlanes) {
        tileSet.clippingPlanes = undefined;
      }
    });

    this.viewer._container.style.cursor = "default";
    this.viewer.scene.forceRender();
  }
}

export default ClippingModel;
