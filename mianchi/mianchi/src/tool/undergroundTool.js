import * as Cesium from "cesium";

export class UndergroundTool {
  constructor(viewer, onContentChange) {
    this.viewer = viewer;
    this.entities = [];
    this.handler = null;
    this.tempEntities = [];
    this.polygonPoints = [];
    this.clippingPlanes = null;
    // this.pipes = [];
    // this.wells = [];
    this.isDrawing = false;
    this.onContentChange = onContentChange;
  }

  startDrawing() {
    this.clear();
    this.isDrawing = true;
    console.log("Starting drawing, creating handler");
    if (!this.viewer.scene.canvas) {
      console.error("Viewer canvas is not available");
      return;
    }
    this.viewer.scene.screenSpaceCameraController.enableInputs = false;
    this.viewer.scene.globe.depthTestAgainstTerrain = true;
    this.viewer.scene.globe.translucent = true;
    this.handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);
    this.handler.setInputAction((movement) => {
      console.log("Left click at:", movement.position);
      const ray = this.viewer.camera.getPickRay(movement.position);
      const position = this.viewer.scene.globe.pick(ray, this.viewer.scene);
      if (position) {
        console.log("Picked position:", position);
        this.addPolygonPoint(position);
      } else {
        console.warn("Failed to pick position");
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    this.handler.setInputAction(() => {
      if (this.polygonPoints.length >= 3) {
        this.createExcavation();
        this.onContentChange(true);
      }
      this.stopDrawing();
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
    this.handler.setInputAction((movement) => {
      if (this.polygonPoints.length > 0) {
        this.updatePreview(movement.endPosition);
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  stopDrawing() {
    this.isDrawing = false;
    if (this.handler) {
      this.handler.destroy();
      this.handler = null;
    }
    this.clearTempEntities();
    this.viewer.scene.screenSpaceCameraController.enableInputs = true;
  }

  addPolygonPoint(position) {
    if (this.polygonPoints.length > 0) {
      const lastPoint = this.polygonPoints[this.polygonPoints.length - 1];
      const distance = Cesium.Cartesian3.distance(lastPoint, position);
      if (distance < 10) {
        console.warn("Points too close, minimum distance is 10 meters");
        return;
      }
    }
    this.polygonPoints.push(position);
    const point = this.viewer.entities.add({
      position: position,
      point: {
        pixelSize: 10,
        color: Cesium.Color.YELLOW,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 1,
      },
    });
    this.tempEntities.push(point);
    if (this.polygonPoints.length > 1) {
      const line = this.viewer.entities.add({
        polyline: {
          positions: [
            this.polygonPoints[this.polygonPoints.length - 2],
            position,
          ],
          width: 2,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.2,
            color: Cesium.Color.CYAN,
          }),
        },
      });
      this.tempEntities.push(line);
    }
  }

  updatePreview(mousePosition) {
    this.clearTempEntities();
    this.polygonPoints.forEach((point) => {
      const entity = this.viewer.entities.add({
        position: point,
        point: {
          pixelSize: 10,
          color: Cesium.Color.YELLOW,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 1,
        },
      });
      this.tempEntities.push(entity);
    });
    for (let i = 1; i < this.polygonPoints.length; i++) {
      const line = this.viewer.entities.add({
        polyline: {
          positions: [this.polygonPoints[i - 1], this.polygonPoints[i]],
          width: 2,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.2,
            color: Cesium.Color.CYAN,
          }),
        },
      });
      this.tempEntities.push(line);
    }
    if (this.polygonPoints.length > 0) {
      const ray = this.viewer.camera.getPickRay(mousePosition);
      const position = this.viewer.scene.globe.pick(ray, this.viewer.scene);
      if (position) {
        const previewLine = this.viewer.entities.add({
          polyline: {
            positions: [
              this.polygonPoints[this.polygonPoints.length - 1],
              position,
            ],
            width: 2,
            material: new Cesium.PolylineDashMaterialProperty({
              color: Cesium.Color.WHITE.withAlpha(0.7),
              dashLength: 16,
            }),
          },
        });
        this.tempEntities.push(previewLine);
      }
    }
  }

  createExcavation() {
    this.clearTempEntities();
    const center = this.computePolygonCenter();
    const depth = -100;
    this.setupClippingPlanes(center, depth);
    this.createExcavationArea(depth);
    // this.createUndergroundPipes();
    // this.createRainWells();
    this.setupInteraction();
    this.onContentChange(true);
    this.viewer.scene.globe.depthTestAgainstTerrain = true;
    this.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        Cesium.Math.toDegrees(
          Cesium.Cartographic.fromCartesian(center).longitude
        ),
        Cesium.Math.toDegrees(
          Cesium.Cartographic.fromCartesian(center).latitude
        ),
        150
      ),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-80),
      },
    });
  }

  computePolygonCenter() {
    const positions = this.polygonPoints.map((p) => {
      const cartographic = Cesium.Cartographic.fromCartesian(p);
      return Cesium.Cartesian3.fromRadians(
        cartographic.longitude,
        cartographic.latitude,
        0
      );
    });
    const sum = positions.reduce((acc, pos) => {
      return Cesium.Cartesian3.add(acc, pos, new Cesium.Cartesian3());
    }, new Cesium.Cartesian3());
    return Cesium.Cartesian3.multiplyByScalar(
      sum,
      1 / positions.length,
      new Cesium.Cartesian3()
    );
  }

  computeBoundingBox() {
    const cartographics = this.polygonPoints.map((point) =>
      Cesium.Cartographic.fromCartesian(point)
    );
    const longitudes = cartographics.map((c) => c.longitude);
    const latitudes = cartographics.map((c) => c.latitude);
    const minLon = Math.min(...longitudes);
    const maxLon = Math.max(...longitudes);
    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const lonRange = Cesium.Math.toDegrees(maxLon - minLon);
    const latRange = Cesium.Math.toDegrees(maxLat - minLat);
    const lonDistance = lonRange * 111000;
    const latDistance = latRange * 111000;
    return Math.max(lonDistance, latDistance) / 2 + 10;
  }

  setupClippingPlanes(center, depth) {
    if (this.clippingPlanes) {
      this.viewer.scene.globe.clippingPlanes = undefined;
    }
    const modelMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(center);
    const distance = this.computeBoundingBox();
    this.clippingPlanes = new Cesium.ClippingPlaneCollection({
      modelMatrix: modelMatrix,
      planes: [
        new Cesium.Plane(new Cesium.Cartesian3(1, 0.0, 0.0), -distance),
        new Cesium.Plane(new Cesium.Cartesian3(-1.0, 0.0, 0.0), -distance),
        new Cesium.Plane(new Cesium.Cartesian3(0.0, 1.0, 0.0), -distance),
        new Cesium.Plane(new Cesium.Cartesian3(0.0, -1.0, 0.0), -distance),
        new Cesium.Plane(new Cesium.Cartesian3(0.0, 0.0, -1.0), -100),
      ],
      edgeWidth: 1.0,
      edgeColor: Cesium.Color.BLACK,
    });
    this.viewer.scene.globe.clippingPlanes = this.clippingPlanes;
    this.viewer.scene.globe.clippingPlanes.enabled = true;
    console.log(
      "Clipping planes set with center:",
      center,
      "distance:",
      distance,
      "depth:",
      -100
    );
  }

  createExcavationArea(depth) {
    console.log("Creating excavation area with depth:", depth);
    const center = this.computePolygonCenter();
    const distance = this.computeBoundingBox();
    const modelMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(center);
    const squarePoints = [
      new Cesium.Cartesian3(-distance, -distance, 0),
      new Cesium.Cartesian3(distance, -distance, 0),
      new Cesium.Cartesian3(distance, distance, 0),
      new Cesium.Cartesian3(-distance, distance, 0),
    ].map((local) => {
      return Cesium.Matrix4.multiplyByPoint(
        modelMatrix,
        local,
        new Cesium.Cartesian3()
      );
    });
    console.log("Square points:", squarePoints);

    const polygon = this.viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(
          squarePoints.map((p) => {
            const carto = Cesium.Cartographic.fromCartesian(p);
            return Cesium.Cartesian3.fromRadians(
              carto.longitude,
              carto.latitude,
              depth
            );
          })
        ),
        material: new Cesium.ImageMaterialProperty({
          image: "/src/assets/wall1.png",
          transparent: true,
          repeat: new Cesium.Cartesian2(1, 1),
        }),
        height: depth,
      },
    });
    this.entities.push(polygon);

    for (let i = 0; i < squarePoints.length; i++) {
      const nextIndex = (i + 1) % squarePoints.length;
      const wall = this.viewer.entities.add({
        wall: {
          positions: [squarePoints[i], squarePoints[nextIndex]],
          material: new Cesium.ImageMaterialProperty({
            image: "/src/assets/wall1.png",
            transparent: true,
            repeat: new Cesium.Cartesian2(2, 1), // 根据实际墙长度调整
          }),
          maximumHeights: [0, 0],
          minimumHeights: [depth, depth],
        },
      });
      this.entities.push(wall);
    }
  }

  //   createUndergroundPipes() {
  //     console.log("Creating pipes");
  //     const pipeData = [
  //       {
  //         name: "管道1",
  //         positions: this.generatePipePath(-30, 0.00015),
  //         color: Cesium.Color.fromCssColorString("#BFFFBF").withAlpha(0.9),
  //         radius: 3,
  //       },
  //       {
  //         name: "管道2",
  //         positions: this.generatePipePath(-50, -0.00015),
  //         color: Cesium.Color.fromCssColorString("#BFFFBF").withAlpha(0.9),
  //         radius: 2,
  //       },
  //     ];
  //     pipeData.forEach((pipe) => {
  //       const pipeEntity = this.viewer.entities.add({
  //         name: pipe.name,
  //         polylineVolume: {
  //           positions: pipe.positions,
  //           shape: this.computeCircle(pipe.radius),
  //           material: pipe.color,
  //         },
  //       });
  //       this.pipes.push(pipeEntity);
  //       console.log("Pipe entity added:", pipeEntity);
  //     });
  //   }

  //   generatePipePath(depth, offset) {
  //     const center = this.computePolygonCenter();
  //     const cartographic = Cesium.Cartographic.fromCartesian(center);
  //     const lon = Cesium.Math.toDegrees(cartographic.longitude);
  //     const lat = Cesium.Math.toDegrees(cartographic.latitude);
  //     const positions = [];
  //     const numPoints = this.polygonPoints.length;
  //     for (let i = 0; i < numPoints; i++) {
  //       const point = this.polygonPoints[i];
  //       const pointCartographic = Cesium.Cartographic.fromCartesian(point);
  //       const pointLon = Cesium.Math.toDegrees(pointCartographic.longitude);
  //       const pointLat = Cesium.Math.toDegrees(pointCartographic.latitude);
  //       positions.push(
  //         Cesium.Cartesian3.fromDegrees(
  //           pointLon + offset,
  //           pointLat + offset,
  //           depth
  //         )
  //       );
  //     }
  //     positions.push(positions[0]);
  //     return positions;
  //   }

  //   createRainWells() {
  //     console.log("Creating wells");
  //     const center = this.computePolygonCenter();
  //     const cartographic = Cesium.Cartographic.fromCartesian(center);
  //     const lon = Cesium.Math.toDegrees(cartographic.longitude);
  //     const lat = Cesium.Math.toDegrees(cartographic.latitude);
  //     const wells = [
  //       { lon: lon + 0.00015, lat: lat + 0.00015, alt: -30, name: "雨水井1" },
  //       { lon: lon - 0.00015, lat: lat - 0.00015, alt: -50, name: "雨水井2" },
  //     ];
  //     wells.forEach((well) => {
  //       const entity = this.viewer.entities.add({
  //         id: well.name,
  //         name: "雨水井",
  //         position: Cesium.Cartesian3.fromDegrees(well.lon, well.lat, well.alt),
  //         cylinder: {
  //           length: 10,
  //           topRadius: 3,
  //           bottomRadius: 3,
  //           material: Cesium.Color.GREEN.withAlpha(0.9),
  //         },
  //       });
  //       this.wells.push(entity);
  //       console.log("Well entity added:", entity);
  //     });
  //   }

  setupInteraction() {
    if (this.handler) {
      this.handler.destroy();
    }
    this.handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);
    // this.handler.setInputAction((event) => {
    //   const pick = this.viewer.scene.pick(event.position);
    //   if (Cesium.defined(pick) && pick.id && pick.id.name === "雨水井") {
    //     this.showWellPopup(
    //       pick.id.position.getValue(this.viewer.clock.currentTime),
    //       pick.id.id
    //     );
    //   }
    // }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  //   showWellPopup(position, name) {
  //     const popup = document.createElement("div");
  //     popup.className = "cesium-popup";
  //     popup.innerHTML = `
  //       <div class="well-popup">
  //         <h3>${name}</h3>
  //         <p>位置: ${position.x.toFixed(6)}, ${position.y.toFixed(6)}</p>
  //         <p>深度: ${position.z.toFixed(2)}米</p>
  //       </div>
  //     `;
  //     document.body.appendChild(popup);
  //     const updatePopupPosition = () => {
  //       const canvasPosition = Cesium.SceneTransforms.wgs84ToWindowCoordinates(
  //         this.viewer.scene,
  //         position
  //       );
  //       if (canvasPosition) {
  //         popup.style.transform = `translate(${canvasPosition.x}px, ${
  //           canvasPosition.y - 140
  //         }px)`;
  //         popup.style.display = "block";
  //       } else {
  //         popup.style.display = "none";
  //       }
  //     };
  //     this.viewer.scene.preRender.addEventListener(updatePopupPosition);
  //     this.handler.setInputAction(() => {
  //       popup.remove();
  //       this.handler.removeInputAction(Cesium.ScreenSpaceEventType.RIGHT_CLICK);
  //     }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
  //   }

  computeCircle(radius) {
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

  clearTempEntities() {
    this.tempEntities.forEach((entity) => {
      if (this.viewer.entities.contains(entity)) {
        this.viewer.entities.remove(entity);
      }
    });
    this.tempEntities = [];
  }

  clear() {
    this.stopDrawing();
    this.clearTempEntities();
    this.entities.forEach((entity) => {
      if (this.viewer.entities.contains(entity)) {
        this.viewer.entities.remove(entity);
      }
    });
    this.entities = [];
    // this.pipes.forEach((pipe) => {
    //   if (this.viewer.entities.contains(pipe)) {
    //     this.viewer.entities.remove(pipe);
    //   }
    // });
    // this.pipes = [];
    // this.wells.forEach((well) => {
    //   if (this.viewer.entities.contains(well)) {
    //     this.viewer.entities.remove(well);
    //   }
    // });
    // this.wells = [];
    this.polygonPoints = [];
    if (this.clippingPlanes) {
      this.viewer.scene.globe.clippingPlanes = undefined;
      this.clippingPlanes = null;
    }
    this.viewer.scene.globe.depthTestAgainstTerrain = false;
    this.viewer.scene.globe.translucent = false;
    this.onContentChange(false);
  }
}
