import * as Cesium from "cesium";

class UndergroundVisualization {
  constructor(viewer, options = {}) {
    this.viewer = viewer;
    this.options = {
      clippingPlaneCenter: [117.139036, 34.216347],
      clippingPlaneDistance: 1000,
      undergroundDepth: -80,
      pipeRadius: 3,
      pipeColor: new Cesium.Color(0.75, 0.9, 0.5, 0.9), // LIGHTGREEN
      wellColor: new Cesium.Color(0, 0.5, 0, 0.9), // GREEN
      wellRadius: 6,
      wellHeight: 16,
      wallMaterial: new Cesium.Color(0.7, 0.7, 0.7, 0.8),
      ...options,
    };
    this.entities = [];
    this.handler = null;
    this.popupManager = null;
    this.clippingPlanes = null; // 保存剪切平面以便清理
  }

  init() {
    this._setupClippingPlanes();
    this._createUndergroundSpace();
    this._setupInteraction();
  }

  _setupClippingPlanes() {
    const [lon, lat] = this.options.clippingPlaneCenter;
    const position = Cesium.Cartographic.toCartesian(
      Cesium.Cartographic.fromDegrees(lon, lat, 0)
    );

    this.clippingPlanes = new Cesium.ClippingPlaneCollection({
      modelMatrix: Cesium.Transforms.eastNorthUpToFixedFrame(position),
      planes: [
        new Cesium.Plane(
          new Cesium.Cartesian3(1, 0.0, 0.0),
          -this.options.clippingPlaneDistance
        ),
        new Cesium.Plane(
          new Cesium.Cartesian3(-1.0, 0.0, 0.0),
          -this.options.clippingPlaneDistance
        ),
        new Cesium.Plane(
          new Cesium.Cartesian3(0.0, 1.0, 0.0),
          -this.options.clippingPlaneDistance
        ),
        new Cesium.Plane(
          new Cesium.Cartesian3(0.0, -1.0, 0.0),
          -this.options.clippingPlaneDistance
        ),
      ],
      edgeWidth: 1.0,
      edgeColor: Cesium.Color.BLACK,
    });

    this.viewer.scene.globe.clippingPlanes = this.clippingPlanes;
  }

  _createUndergroundSpace() {
    const boundaryCoords = [
      117.128186, 34.225362, 117.128186, 34.207334, 117.149889, 34.207334,
      117.149889, 34.225362,
    ];

    this._addPolygon(
      Cesium.Cartesian3.fromDegreesArray(boundaryCoords),
      this.options.undergroundDepth
    );

    this._createWalls(boundaryCoords);
    this._createPipes();
    this._createRainWells();
  }

  _addPolygon(positions, height, material) {
    const entity = this.viewer.entities.add({
      polygon: {
        hierarchy: { positions },
        material: material || this.options.wallMaterial,
        height: height || this.options.undergroundDepth,
      },
    });
    this.entities.push(entity);
    return entity;
  }

  _createWalls(boundaryCoords) {
    const [lon1, lat1, lon2, lat2, lon3, lat3, lon4, lat4] = boundaryCoords;
    const height = 60;

    const walls = [
      [
        lon1,
        lat1,
        height,
        lon1,
        lat2,
        height,
        lon1,
        lat2,
        this.options.undergroundDepth,
        lon1,
        lat1,
        this.options.undergroundDepth,
      ],
      [
        lon1,
        lat2,
        height,
        lon3,
        lat2,
        height,
        lon3,
        lat2,
        this.options.undergroundDepth,
        lon1,
        lat2,
        this.options.undergroundDepth,
      ],
      [
        lon3,
        lat2,
        height,
        lon3,
        lat4,
        25,
        lon3,
        lat4,
        this.options.undergroundDepth,
        lon3,
        lat2,
        this.options.undergroundDepth,
      ],
      [
        lon1,
        lat1,
        height,
        lon3,
        lat4,
        25,
        lon3,
        lat4,
        this.options.undergroundDepth,
        lon1,
        lat1,
        this.options.undergroundDepth,
      ],
    ];

    walls.forEach((wallCoords) => {
      this._addPolygon(
        Cesium.Cartesian3.fromDegreesArrayHeights(wallCoords),
        undefined,
        this.options.wallMaterial
      );
    });
  }

  _createPipes() {
    const pipes = [
      {
        name: "管道1",
        positions: [
          [117.144484, 34.219337, -12],
          [117.144494, 34.219479, -12],
        ],
        radius: 3,
      },
      {
        name: "管道2",
        positions: [
          [117.144513, 34.22035, -12],
          [117.144837, 34.220137, -12],
        ],
        radius: 2,
      },
    ];

    pipes.forEach((pipe) => {
      this._addPipe(pipe.positions, pipe.radius, pipe.name);
    });
  }

  _addPipe(positions, radius, name) {
    const entity = this.viewer.entities.add({
      name: name || "管道",
      polylineVolume: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights(positions.flat()),
        perPositionHeight: true,
        shape: this._computeCircle(radius || this.options.pipeRadius),
        material: this.options.pipeColor,
      },
    });
    this.entities.push(entity);
    return entity;
  }

  _createRainWells() {
    const wells = [
      { lon: 117.145498, lat: 34.219465, alt: -9 },
      { lon: 117.143992, lat: 34.219264, alt: -9 },
    ];

    wells.forEach((well, index) => {
      this._addRainWell(well.lon, well.lat, well.alt, `雨水井${index}`);
    });

    this._addRainWell(117.14378, 34.220899, -7, "雨水井50", Cesium.Color.GREEN);
    this._addRainWell(117.13875, 34.213156, -8, "雨水井51", Cesium.Color.GREEN);
  }

  _addRainWell(lon, lat, alt, name, color) {
    const entity = this.viewer.entities.add({
      id: name,
      name: "雨水井",
      position: Cesium.Cartesian3.fromDegrees(lon, lat, alt),
      cylinder: {
        length: this.options.wellHeight,
        topRadius: this.options.wellRadius,
        bottomRadius: this.options.wellRadius,
        material: color || this.options.wellColor,
      },
    });
    this.entities.push(entity);
    return entity;
  }

  _computeCircle(radius) {
    const positions = [];
    for (let i = 0; i < 360; i++) {
      const radians = Cesium.Math.toRadians(i);
      positions.push(
        new Cesium.Cartesian2(
          radius * Math.cos(radians),
          radius * Math.sin(radians)
        )
      );
    }
    return positions;
  }

  _setupInteraction() {
    if (this.handler) {
      this.handler.destroy();
    }

    this.handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);

    this.handler.setInputAction((event) => {
      const pick = this.viewer.scene.pick(event.position);
      if (Cesium.defined(pick) && pick.id && pick.id.name === "雨水井") {
        this._showWellPopup(
          pick.id.position.getValue(this.viewer.clock.currentTime)
        );
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    this.handler.setInputAction(() => {
      this._clearPopups();
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
  }
  _showWellPopup(position) {
    if (!this.popupManager) {
      this.popupManager = new PopupManager(this.viewer);
    }

    this.popupManager.showPopup({
      position,
      content: `<div class="well-popup">
        <h3>雨水井信息</h3>
        <p>位置: ${position.x.toFixed(6)}, ${position.y.toFixed(6)}</p>
        <p>深度: ${position.z.toFixed(2)}米</p>
      </div>`,
      offset: { x: 0, y: -140 },
    });
  }

  _clearPopups() {
    if (this.popupManager) {
      this.popupManager.clearAll();
    }
  }

  clear() {
    this.entities.forEach((entity) => {
      if (this.viewer.entities.contains(entity)) {
        this.viewer.entities.remove(entity);
      }
    });
    this.entities = [];

    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }

    if (this.popupManager) {
      this.popupManager.destroy();
      this.popupManager = null;
    }

    if (this.clippingPlanes) {
      this.viewer.scene.globe.clippingPlanes = undefined;
      this.clippingPlanes = null;
    }
  }
}

class PopupManager {
  constructor(viewer) {
    this.viewer = viewer;
    this.popups = [];
    this.container = document.createElement("div");
    this.container.className = "cesium-popup-container";
    document.body.appendChild(this.container);
  }

  showPopup(options) {
    const { position, content, offset = { x: 0, y: 0 } } = options;
    const popup = document.createElement("div");
    popup.className = "cesium-popup";
    popup.innerHTML = content;

    this.container.appendChild(popup);
    this.popups.push(popup);

    this.viewer.scene.preRender.addEventListener(() => {
      const canvasPosition = Cesium.SceneTransforms.wgs84ToWindowCoordinates(
        this.viewer.scene,
        position
      );
      if (canvasPosition) {
        popup.style.transform = `translate(${canvasPosition.x + offset.x}px, ${
          canvasPosition.y + offset.y
        }px)`;
        popup.style.display = "block";
      } else {
        popup.style.display = "none";
      }
    });
  }

  clearAll() {
    this.popups.forEach((popup) => popup.remove());
    this.popups = [];
  }

  destroy() {
    this.clearAll();
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}

export default UndergroundVisualization;
