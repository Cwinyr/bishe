import { ref, reactive } from "vue";
import * as Cesium from "cesium";

class Section {
  constructor(option) {
    this.viewer = option.viewer;
    this.canvas = option.canvas;
    this.sectionContainer = option.sectionContainer;
    this.cursor = option.cursor;
    this.label = option.label;
    this.isSection = option.isSection;
    this.isShowCanvas = option.isShowCanvas;
    this.selectCoal = option.selectCoal;

    if (!this.viewer) {
      throw new Error("Cesium Viewer 未提供或无效");
    }
    if (!this.canvas) {
      throw new Error("Canvas ref 未提供");
    }
    if (!this.sectionContainer) {
      throw new Error("SectionContainer ref 未提供");
    }

    this.tileSet = reactive([]);
    this.vlinePositions = [];
    this.groundLinePositions = reactive([]);
    this.loading = ref(false);
    this.sectionLineStart = ref(null);
    this.sectionLineEnd = ref(null);
    this.blank = ref(50);
    this.blankY = ref(30);
    this.polyline = null;
    this.groundLine = null;
    this.eventHandler = null;
    this.clippingPlanesList = [];
    this.crossPointsRs2 = {};
    this.crossPointsRe2 = {};
    this.deltaYMeter = 0;
    this.allRegions = [];
    this.colorMateria = {};
    this.wallEntitys = [];
    this.pointEntities = [];
    this.distance = 0; // 保存剖面线距离
    this.count = 0; // 保存采样点数量

    this.init();
  }

  init() {
    this.clear();
    this.initEventHandler();
  }

  initEventHandler() {
    if (this.eventHandler) {
      this.eventHandler.destroy();
      this.eventHandler = null;
    }
    this.eventHandler = new Cesium.ScreenSpaceEventHandler(this.viewer.canvas);
  }

  onDrawPolyline() {
    this.clear();
    this.viewer.scene.globe.depthTestAgainstTerrain = true;
    this.viewer.canvas.style.cursor = "crosshair";
    let arr = [];
    let isDrawing = true;

    this.initEventHandler();
    let lastClickTime = 0;

    const handleClick = (movement) => {
      if (!isDrawing) return;

      const currentTime = Date.now();
      if (currentTime - lastClickTime < 500) return;
      lastClickTime = currentTime;

      const position = this.viewer.scene.pickPosition(movement.position);
      if (!Cesium.defined(position)) {
        alert("无法拾取位置，请在模型范围内点击");
        return;
      }

      arr.push(position);

      if (arr.length === 1) {
        this.polyline = this.drawPolyline(arr);
      } else if (arr.length === 2) {
        this.viewer.canvas.style.cursor = "default";
        isDrawing = false;
        this.eventHandler.destroy();
        this.eventHandler = null;
        this.loading.value = true;
        this.section(arr[0], arr[1]).catch((error) => {
          alert(`生成剖面失败：${error.message || "未知错误"}`);
          this.loading.value = false;
        });
        arr = [];
        if (this.polyline) {
          this.viewer.entities.remove(this.polyline);
          this.polyline = null;
        }
      }
    };

    this.eventHandler.setInputAction(
      handleClick,
      Cesium.ScreenSpaceEventType.LEFT_CLICK
    );

    this.eventHandler.setInputAction((movement) => {
      if (!isDrawing || arr.length !== 1) return;
      const position = this.viewer.scene.pickPosition(movement.endPosition);
      if (!Cesium.defined(position)) return;
      if (this.polyline) {
        this.polyline.polyline.positions = new Cesium.CallbackProperty(
          () => [arr[0], position],
          false
        );
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  }

  drawPolyline(positions) {
    return this.viewer.entities.add({
      polyline: {
        positions: new Cesium.CallbackProperty(() => positions, false),
        width: 5,
        material: new Cesium.PolylineGlowMaterialProperty({
          glowPower: 0.2,
          color: Cesium.Color.RED,
        }),
        clampToGround: true,
      },
    });
  }

  async section(start, end) {
    if (!Cesium.defined(start) || !Cesium.defined(end)) {
      throw new Error("Invalid start or end position");
    }

    this.isShowCanvas.value = true;
    this.isSection.value = true;
    this.loading.value = true;
    const interval = 5.0;

    this.sectionLineStart.value = start;
    this.sectionLineEnd.value = end;

    const startC = Cesium.Cartographic.fromCartesian(start);
    const endC = Cesium.Cartographic.fromCartesian(end);
    const geodesic = new Cesium.EllipsoidGeodesic(startC, endC);
    const distance = geodesic.surfaceDistance;
    if (isNaN(distance) || distance <= 0 || distance < 2) {
      throw new Error("剖面线距离太短，请选择至少 50 米以上的范围");
    }

    this.distance = distance; // 保存距离
    let count = Math.round(distance / interval + 0.5);
    count = count > 100 ? 100 : count;
    this.count = count; // 保存采样点数量

    const positions = [];
    for (let i = 0; i <= count; i++) {
      const clipPoint = Cesium.Cartesian3.lerp(
        start,
        end,
        i / count,
        new Cesium.Cartesian3()
      );
      positions.push(clipPoint);
    }

    this.viewer.scene.globe.depthTestAgainstTerrain = true;

    const allCrossPromise = this.getCrossPointsPromise(positions);
    const crossResults = await Promise.all(allCrossPromise);
    this.tileSet.length = 0;
    const crossPointsRs = {};
    const crossPointsRe = {};
    let maxHeight = -999999;
    let minHeight = 999999;

    for (let i = 0; i < crossResults.length; i++) {
      const crossResult = crossResults[i] || [];
      if (i % 2 === 0) {
        const index = i / 2;
        crossResult.forEach((crossPosition) => {
          let b3dm, pnt;
          if (crossPosition?.object?.primitive) {
            const primitive = crossPosition.object.primitive;
            b3dm = primitive.id || primitive.Label || "unknown_layer";
            pnt = Cesium.Cartographic.fromCartesian(crossPosition.position);
          } else if (crossPosition?.entity) {
            const entity = crossPosition.entity;
            b3dm = entity.name || "pipeline";
            pnt = Cesium.Cartographic.fromCartesian(crossPosition.position);
          } else {
            return;
          }
          if (isNaN(pnt.height)) return;
          if (!(b3dm in crossPointsRs)) {
            crossPointsRs[b3dm] = [];
            this.tileSet.push({
              file: b3dm,
              name: b3dm,
              batchId: b3dm,
              color:
                b3dm === "pipeline"
                  ? "rgb(255, 0, 0)"
                  : this.getLayerColor(b3dm),
              minHeight: 9999,
              maxHeight: -9999,
              volume: 9999,
            });
            this.colorMateria[b3dm] = Cesium.Color.fromCssColorString(
              b3dm === "pipeline" ? "red" : this.getLayerColor(b3dm)
            ).withAlpha(0.7);
          }
          crossPointsRs[b3dm].push([index, pnt.height]);
          if (maxHeight < pnt.height) maxHeight = pnt.height;
        });
      } else {
        const index = (i - 1) / 2;
        crossResult.forEach((crossPosition) => {
          let b3dm, pnt;
          if (crossPosition?.object?.primitive) {
            const primitive = crossPosition.object.primitive;
            b3dm = primitive.id || primitive.Label || "unknown_layer";
            pnt = Cesium.Cartographic.fromCartesian(crossPosition.position);
          } else if (crossPosition?.entity) {
            const entity = crossPosition.entity;
            b3dm = entity.name || "pipeline";
            pnt = Cesium.Cartographic.fromCartesian(crossPosition.position);
          } else {
            return;
          }
          if (isNaN(pnt.height)) return;
          crossPointsRe[b3dm] = crossPointsRe[b3dm] || [];
          crossPointsRe[b3dm].push([index, pnt.height]);
          if (minHeight > pnt.height) minHeight = pnt.height;
        });
      }
    }

    if (!Object.keys(crossPointsRs).length) {
      throw new Error("未找到有效交点，请检查地质模型或剖面线位置");
    }
    this.crossPointsRs2 = crossPointsRs;
    this.crossPointsRe2 = crossPointsRe;
    this.setHeight(this.tileSet, crossPointsRs, crossPointsRe);
    this.allFinished(
      start,
      end,
      distance,
      interval,
      count,
      maxHeight,
      minHeight,
      crossPointsRs,
      crossPointsRe,
      []
    );
  }

  getCrossPointsPromise(positions) {
    const allPromise = [];
    positions.forEach((position, index) => {
      const pnt = Cesium.Cartographic.fromCartesian(position);
      const startP = Cesium.Cartesian3.fromRadians(
        pnt.longitude,
        pnt.latitude,
        500
      );
      const endP = Cesium.Cartesian3.fromRadians(
        pnt.longitude,
        pnt.latitude,
        -500
      );
      const directionS = Cesium.Cartesian3.normalize(
        Cesium.Cartesian3.subtract(endP, startP, new Cesium.Cartesian3()),
        new Cesium.Cartesian3()
      );
      const directionE = new Cesium.Cartesian3(
        -directionS.x,
        -directionS.y,
        -directionS.z
      );
      const rayS = new Cesium.Ray(startP, directionS);
      const rayE = new Cesium.Ray(endP, directionE);

      const resultS = this.viewer.scene.drillPickFromRay(rayS, 10);
      const resultE = this.viewer.scene.drillPickFromRay(rayE, 10);
      const resultsS = resultS || [];
      const resultsE = resultE || [];

      allPromise.push(Promise.resolve(resultsS), Promise.resolve(resultsE));
    });
    return allPromise;
  }

  setHeight(tileSet, crossPointsRs, crossPointsRe) {
    for (const tile of tileSet) {
      const name = tile.name;
      if (crossPointsRs[name]) {
        const heights = crossPointsRs[name]
          .map((val) => val[1])
          .filter((h) => !isNaN(h));
        if (heights.length) {
          tile.maxHeight = Math.max(...heights).toFixed(2);
        }
      }
      if (crossPointsRe[name]) {
        const heights = crossPointsRe[name]
          .map((val) => val[1])
          .filter((h) => !isNaN(h));
        if (heights.length) {
          tile.minHeight = Math.min(...heights).toFixed(2);
        }
      }
    }
  }

  allFinished(
    start,
    end,
    distance,
    interval,
    count,
    maxHeight,
    minHeight,
    crossPointsRs,
    crossPointsRe,
    groundHeights
  ) {
    try {
      this.makeSection(
        start,
        end,
        distance,
        interval,
        count,
        maxHeight,
        minHeight,
        crossPointsRs,
        crossPointsRe,
        groundHeights
      );
      this.drawAuxiliaryLineOnMap();
      this.drawClippingPlane();
    } catch (error) {
      throw error;
    } finally {
      this.loading.value = false;
    }
  }

  makeSection(
    start,
    end,
    distance,
    interval,
    count,
    maxHeight,
    minHeight,
    crossPointsRs,
    crossPointsRe,
    groundHeights
  ) {
    if (
      !this.canvas ||
      !this.canvas.value ||
      !this.sectionContainer ||
      !this.sectionContainer.value
    ) {
      alert("画布未初始化，请检查 canvas 和 container 是否正确绑定到 DOM 元素");
      return;
    }

    const canvas = this.canvas.value;
    const container = this.sectionContainer.value;
    canvas.width = container.offsetWidth;
    canvas.height = container.offsetHeight;

    const context = canvas.getContext("2d");
    if (!context) {
      alert("无法获取画布上下文");
      return;
    }

    if (isNaN(maxHeight) || isNaN(minHeight)) {
      alert("无效的高度数据，无法渲染剖面");
      return;
    }
    maxHeight = (Math.floor(maxHeight / 10) + 1) * 10;
    minHeight = (Math.floor(minHeight / 10) - 1) * 10;

    const dataWidth = canvas.width - this.blank.value * 2;
    const dataHeight = canvas.height - this.blankY.value * 2;

    this.renderBackground(context, dataWidth, dataHeight);
    if (!Object.keys(crossPointsRs).length) {
      context.fillStyle = "#FFFFFF";
      context.font = "16px Arial";
      context.fillText("无剖面数据", canvas.width / 2 - 50, canvas.height / 2);
      return;
    }
    this.renderCoal(
      context,
      dataWidth,
      dataHeight,
      count,
      maxHeight,
      minHeight,
      crossPointsRs,
      crossPointsRe
    );
    this.renderHeight(context, dataWidth, dataHeight, maxHeight, minHeight);
    this.renderDistance(context, dataWidth, dataHeight, distance);
  }

  renderBackground(context, width, height) {
    context.fillStyle = "#5A5A5AEE";
    context.fillRect(
      0,
      0,
      width + this.blank.value * 2,
      height + this.blankY.value * 2
    );
  }

  renderCoal(
    context,
    width,
    height,
    count,
    maxHeight,
    minHeight,
    crossPointsRs,
    crossPointsRe
  ) {
    this.allRegions = [];
    const xAvg = width / (count + 1);
    const deltaYMeter = Math.abs(maxHeight - minHeight) / height;
    this.deltaYMeter = deltaYMeter;

    // 先绘制地层（填充）
    Object.keys(crossPointsRs).forEach((key) => {
      if (key === "pipeline") return; // 跳过管线，先绘制地层
      const curRs = crossPointsRs[key] || [];
      const curRe = crossPointsRe[key] || [];
      const tile = this.tileSet.find((x) => x.file === key);
      if (!tile) return;
      context.strokeStyle = tile.color;
      context.fillStyle = tile.color;
      context.lineWidth = 1;

      if (!curRs.length || !curRe.length) return;

      const crossPointsLength = Math.min(curRs.length, curRe.length);
      let rsPos = [];
      let rePos = [];
      const savePos = [];

      for (let i = 0; i < crossPointsLength; ++i) {
        const xRs = Math.round(
          xAvg * curRs[i][0] + xAvg / 2 + this.blank.value
        );
        const yRs = Math.round(
          height - (curRs[i][1] - minHeight) / deltaYMeter + this.blankY.value
        );
        rsPos.push([xRs, yRs]);

        const xRe = Math.round(
          xAvg * curRe[i][0] + xAvg / 2 + this.blank.value
        );
        const yRe = Math.round(
          height - (curRe[i][1] - minHeight) / deltaYMeter + this.blankY.value
        );
        rePos.push([xRe, yRe]);
      }

      if (rsPos.length && rePos.length) {
        context.beginPath();
        context.moveTo(rsPos[0][0], rsPos[0][1]);
        savePos.push([rsPos[0][0], rsPos[0][1]]);
        for (let m = 1; m < rsPos.length; ++m) {
          context.lineTo(rsPos[m][0], rsPos[m][1]);
          savePos.push([rsPos[m][0], rsPos[m][1]]);
        }
        for (let m = rePos.length - 1; m >= 0; --m) {
          context.lineTo(rePos[m][0], rePos[m][1]);
          savePos.push([rePos[m][0], rePos[m][1]]);
        }
        context.closePath();
        context.fill();
        context.stroke();
        this.allRegions.push({
          pos: savePos,
          name: tile.name,
          file: tile.file,
          minHeight: tile.minHeight,
          maxHeight: tile.maxHeight,
          volume: tile.volume,
          color: tile.color,
        });
      }
    });

    // 单独绘制管线（不填充，仅描边）
    Object.keys(crossPointsRs).forEach((key) => {
      if (key !== "pipeline") return; // 只绘制管线
      const curRs = crossPointsRs[key] || [];
      const curRe = crossPointsRe[key] || [];
      const tile = this.tileSet.find((x) => x.file === key);
      if (!tile) return;
      context.strokeStyle = tile.color;
      context.lineWidth = 5; // 管线粗线

      if (!curRs.length || !curRe.length) return;

      const crossPointsLength = Math.min(curRs.length, curRe.length);
      let rsPos = [];
      const savePos = [];

      for (let i = 0; i < crossPointsLength; ++i) {
        const xRs = Math.round(
          xAvg * curRs[i][0] + xAvg / 2 + this.blank.value
        );
        const yRs = Math.round(
          height - (curRs[i][1] - minHeight) / deltaYMeter + this.blankY.value
        );
        rsPos.push([xRs, yRs]);
      }

      if (rsPos.length) {
        context.beginPath();
        context.moveTo(rsPos[0][0], rsPos[0][1]);
        savePos.push([rsPos[0][0], rsPos[0][1]]);
        for (let m = 1; m < rsPos.length; ++m) {
          context.lineTo(rsPos[m][0], rsPos[m][1]);
          savePos.push([rsPos[m][0], rsPos[m][1]]);
        }
        context.stroke();
        this.allRegions.push({
          pos: savePos,
          name: tile.name,
          file: tile.file,
          minHeight: tile.minHeight,
          maxHeight: tile.maxHeight,
          volume: tile.volume,
          color: tile.color,
        });
      }
    });
  }

  renderHeight(context, width, height, maxHeight, minHeight) {
    context.save();
    context.lineWidth = 0.5;
    context.strokeStyle = "#00000099";
    context.fillStyle = "#FFFFFF";
    context.font = "14px Arial";
    context.textBaseline = "top";
    context.setLineDash([10, 10]);

    const tenCounts = (maxHeight - minHeight) / 10;
    for (let i = 1; i < 7; ++i) {
      const hY = (tenCounts / 7) * i * 10;
      const y = Math.round(height - hY / this.deltaYMeter) + this.blank.value;
      context.beginPath();
      context.moveTo(this.blank.value, y);
      context.lineTo(this.blank.value + width, y);
      context.fillText(hY + minHeight + "m", 15, y - 5);
      context.stroke();
    }

    context.lineWidth = 1.0;
    context.strokeStyle = "#FFFFFF";
    context.setLineDash([0]);
    context.moveTo(this.blank.value, height + this.blankY.value);
    context.lineTo(this.blank.value + width, height + this.blankY.value);
    context.moveTo(this.blank.value, height + this.blankY.value);
    context.lineTo(this.blank.value, this.blankY.value);
    context.fillText("高程(m)", 15, this.blankY.value - 5);
    context.stroke();
    context.restore();
  }

  renderDistance(context, width, height, distance) {
    context.save();
    context.lineWidth = 0.5;
    context.strokeStyle = "#FFFFFF";
    context.fillStyle = "#FFFFFF";
    context.font = "14px Arial";
    context.textBaseline = "top";

    const tenDistance = Math.floor(distance / 10) * 10;
    const deltaXMeter = distance / width;
    for (let i = 1; i < 30; ++i) {
      const hX = (tenDistance / 30) * i;
      const x = Math.round(hX / deltaXMeter) + this.blank.value;
      context.beginPath();
      context.moveTo(x, this.blankY.value + height);
      context.lineTo(x, this.blankY.value + height + 5);
      context.fillText(hX + "m", x, this.blankY.value + height + 6);
      context.stroke();
    }
    context.restore();
  }

  drawAuxiliaryLineOnMap() {
    if (this.groundLine) {
      this.viewer.entities.remove(this.groundLine);
      this.groundLine = null;
    }
    if (this.vlinePositions.length) {
      this.groundLine = this.viewer.entities.add({
        polyline: {
          positions: new Cesium.CallbackProperty(
            () => this.vlinePositions,
            false
          ),
          width: 2,
          material: Cesium.Color.YELLOW,
        },
      });
    }
  }

  drawClippingPlane() {
    this.clippingPlanesList.forEach((cp) => {
      if (cp && !cp.isDestroyed()) {
        cp._planes = [];
        cp.destroy();
      }
    });
    this.clippingPlanesList = [];

    const start = this.sectionLineStart.value;
    const end = this.sectionLineEnd.value;
    if (!start || !end) return;

    const startC = Cesium.Cartographic.fromCartesian(start);
    const endC = Cesium.Cartographic.fromCartesian(end);
    const startCartesian = Cesium.Cartesian3.fromRadians(
      startC.longitude,
      startC.latitude,
      startC.height
    );
    const endCartesian = Cesium.Cartesian3.fromRadians(
      endC.longitude,
      endC.latitude,
      endC.height
    );
    const direction = Cesium.Cartesian3.subtract(
      endCartesian,
      startCartesian,
      new Cesium.Cartesian3()
    );
    const up = Cesium.Cartesian3.fromRadians(
      startC.longitude,
      startC.latitude,
      startC.height + 1
    );
    const upVector = Cesium.Cartesian3.subtract(
      up,
      startCartesian,
      new Cesium.Cartesian3()
    );
    let normal = Cesium.Cartesian3.cross(
      direction,
      upVector,
      new Cesium.Cartesian3()
    );
    normal = Cesium.Cartesian3.normalize(normal, normal);

    const midpoint = Cesium.Cartesian3.lerp(
      startCartesian,
      endCartesian,
      0.5,
      new Cesium.Cartesian3()
    );
    const testPoint = Cesium.Cartesian3.add(
      midpoint,
      normal,
      new Cesium.Cartesian3()
    );
    const plane = Cesium.Plane.fromPointNormal(midpoint, normal);
    let distance = Cesium.Plane.getPointDistance(plane, endCartesian);
    if (distance < 0) {
      normal = Cesium.Cartesian3.negate(normal, new Cesium.Cartesian3());
    }

    const clippingPlane = new Cesium.ClippingPlane(
      normal,
      -Cesium.Cartesian3.dot(normal, midpoint)
    );

    this.viewer.scene.primitives._primitives.forEach((primitive, index) => {
      if (primitive instanceof Cesium.Cesium3DTileset) {
        const modelMatrix = primitive.modelMatrix || Cesium.Matrix4.IDENTITY;
        const inverseModelMatrix = Cesium.Matrix4.inverse(
          modelMatrix,
          new Cesium.Matrix4()
        );
        const transformedNormal = Cesium.Matrix4.multiplyByVector(
          inverseModelMatrix,
          new Cesium.Cartesian4(normal.x, normal.y, normal.z, 0),
          new Cesium.Cartesian4()
        );
        const transformedMidpoint = Cesium.Matrix4.multiplyByPoint(
          inverseModelMatrix,
          midpoint,
          new Cesium.Cartesian3()
        );
        const transformedClippingPlane = new Cesium.ClippingPlane(
          new Cesium.Cartesian3(
            transformedNormal.x,
            transformedNormal.y,
            transformedNormal.z
          ),
          -Cesium.Cartesian3.dot(
            new Cesium.Cartesian3(
              transformedNormal.x,
              transformedNormal.y,
              transformedNormal.z
            ),
            transformedMidpoint
          )
        );

        if (
          !primitive.clippingPlanes ||
          primitive.clippingPlanes.isDestroyed()
        ) {
          primitive.clippingPlanes = new Cesium.ClippingPlaneCollection({
            planes: [transformedClippingPlane],
            unionClippingRegions: false,
            edgeWidth: 2.0,
            edgeColor: Cesium.Color.BLACK,
            enabled: true,
            modelMatrix: modelMatrix,
          });
        } else {
          primitive.clippingPlanes.add(transformedClippingPlane);
        }
        this.clippingPlanesList.push(primitive.clippingPlanes);
      }
    });

    this.viewer.scene.requestRender();
  }

  handleMouseMove(event) {
    if (!this.isSection.value) return;
    if (event.offsetX < this.blank.value || event.offsetY < 0) return;

    if (!this.cursor.value) return;

    this.cursor.value.style.marginLeft = event.offsetX + "px";
    const start = this.sectionLineStart.value;
    const end = this.sectionLineEnd.value;
    if (!start || !end) return;

    const clipPoint = Cesium.Cartesian3.lerp(
      start,
      end,
      (event.offsetX - this.blank.value) /
        (this.sectionContainer.value.offsetWidth - this.blank.value * 2),
      new Cesium.Cartesian3()
    );
    let topP = Cesium.Cartographic.fromCartesian(clipPoint);
    let bottomP = Cesium.Cartographic.fromCartesian(clipPoint);
    topP.height += 100;
    bottomP.height -= 5000;
    this.vlinePositions = [
      Cesium.Cartographic.toCartesian(topP),
      Cesium.Cartographic.toCartesian(bottomP),
    ];

    const index = Math.floor(
      ((event.offsetX - this.blank.value) /
        (this.sectionContainer.value.offsetWidth - this.blank.value * 2)) *
        this.count
    );

    if (this.allRegions.length) {
      for (let i = this.allRegions.length - 1; i >= 0; i--) {
        const region = this.allRegions[i];
        const result = this.isInPolygon(
          [event.offsetX, event.offsetY],
          region.pos
        );
        if (result.inner) {
          this.selectCoal.name = region.name;
          this.selectCoal.color = region.color;
          const maxHeight = Number(
            this.getMesByIndex(this.crossPointsRs2[region.name], index) || 0
          ).toFixed(2);
          const minHeight = Number(
            this.getMesByIndex(this.crossPointsRe2[region.name], index) || 0
          ).toFixed(2);
          const thickness = Math.abs(maxHeight - minHeight).toFixed(2);
          this.selectCoal.thickness = thickness;
          this.selectCoal.minHeight = region.minHeight;
          this.selectCoal.maxHeight = region.maxHeight;
          this.selectCoal.thisMaxHeight = maxHeight;
          this.selectCoal.thisMinHeight = minHeight;
          // 估算体积：厚度 * 宽度（distance / count）* 长度（假设为 1 米）
          this.selectCoal.volume = (
            thickness *
            (this.distance / this.count) *
            1
          ).toFixed(2);
          this.label.value.style.left = event.offsetX + 10 + "px";
          this.label.value.style.top = event.offsetY - 80 + "px";
          this.label.value.style.backgroundColor = "rgba(0, 0, 0, 0.8)";
          this.label.value.style.color = "#FFFFFF";
          this.label.value.style.padding = "5px";
          this.label.value.style.borderRadius = "5px";
          this.label.value.innerHTML = `
            层名: ${this.selectCoal.name}<br>
            颜色: <span style="background-color:${this.selectCoal.color};width:10px;height:10px;display:inline-block;"></span><br>
            厚度: ${this.selectCoal.thickness} m<br>
            最低高度: ${this.selectCoal.minHeight} m<br>
            最高高度: ${this.selectCoal.maxHeight} m<br>
            当前最高: ${this.selectCoal.thisMaxHeight} m<br>
            当前最低: ${this.selectCoal.thisMinHeight} m<br>
            体积: ${this.selectCoal.volume} m³
          `;
          this.label.value.style.display = "block";
          this.viewer.scene.requestRender();
          return;
        }
      }
    }

    this.selectCoal.name = "";
    this.selectCoal.thickness = -1;
    this.selectCoal.minHeight = -1;
    this.selectCoal.maxHeight = -1;
    this.selectCoal.thisMaxHeight = -1;
    this.selectCoal.thisMinHeight = -1;
    this.selectCoal.volume = -1;
    this.selectCoal.color = "";
    this.label.value.style.display = "none";
    this.viewer.scene.requestRender();
  }

  isInPolygon(checkPoint, polygonPoints) {
    let counter = 0;
    let xInters;
    let p1 = polygonPoints[0];
    const tolerance = 2.0;

    for (let i = 1; i <= polygonPoints.length; i++) {
      const p2 = polygonPoints[i % polygonPoints.length];
      if (
        checkPoint[0] > Math.min(p1[0], p2[0]) &&
        checkPoint[0] <= Math.max(p1[0], p2[0]) &&
        checkPoint[1] <= Math.max(p1[1], p2[1])
      ) {
        if (p1[0] !== p2[0]) {
          xInters =
            ((checkPoint[0] - p1[0]) * (p2[1] - p1[1])) / (p2[0] - p1[0]) +
            p1[1];
          if (Math.abs(checkPoint[1] - xInters) < tolerance) {
            return { inner: true, height: 0 };
          }
          if (p1[1] === p2[1] || checkPoint[1] <= xInters) {
            counter++;
          }
        }
      }
      p1 = p2;
    }
    return counter % 2 === 0
      ? { inner: false, height: 0 }
      : { inner: true, height: 0 };
  }

  getMesByIndex(MList, index) {
    if (!MList || !MList.length) return 0;
    let closestMes = MList[0];
    for (const mes of MList) {
      if (mes[0] <= index) {
        closestMes = mes;
      } else {
        break;
      }
    }
    return closestMes[1];
  }

  getLayerColor(layerName) {
    const colors = {
      砂砾层: "rgb(139, 69, 19)", // 棕色
      黏土层: "rgb(255, 215, 0)", // 黄色
      细砾层: "rgb(255, 105, 180)", // 粉红
      粉质黏土: "rgb(0, 0, 255)", // 蓝色
      表土层: "rgb(0, 100, 0)", // 深绿
    };
    return (
      colors[layerName] ||
      `rgb(${Math.round(Math.random() * 255)},${Math.round(
        Math.random() * 255
      )},${Math.round(Math.random() * 255)})`
    );
  }

  clear() {
    this.isSection.value = false;
    this.loading.value = false;
    this.isShowCanvas.value = false;

    if (this.eventHandler) {
      this.eventHandler.destroy();
      this.eventHandler = null;
    }

    if (this.polyline) {
      this.viewer.entities.remove(this.polyline);
      this.polyline = null;
    }

    if (this.groundLine) {
      this.viewer.entities.remove(this.groundLine);
      this.groundLine = null;
    }

    this.clippingPlanesList.forEach((cp) => {
      if (cp && !cp.isDestroyed()) {
        cp._planes = [];
        cp.destroy();
      }
    });
    this.clippingPlanesList = [];

    this.viewer.scene.primitives._primitives.forEach((primitive) => {
      if (
        primitive instanceof Cesium.Cesium3DTileset &&
        primitive.clippingPlanes
      ) {
        if (
          primitive.clippingPlanes &&
          !primitive.clippingPlanes.isDestroyed()
        ) {
          primitive.clippingPlanes._planes = [];
          primitive.clippingPlanes.destroy();
        }
        primitive.clippingPlanes = null;
      }
    });

    this.wallEntitys.forEach((wall) => {
      if (wall) this.viewer.entities.remove(wall);
    });
    this.wallEntitys = [];
    this.pointEntities.forEach((point) => {
      if (point) this.viewer.entities.remove(point);
    });
    this.pointEntities = [];

    this.vlinePositions = [];
    this.groundLinePositions.length = 0;
    this.allRegions = [];
    this.colorMateria = {};
    this.crossPointsRs2 = {};
    this.crossPointsRe2 = {};
    this.deltaYMeter = 0;
    this.sectionLineStart.value = null;
    this.sectionLineEnd.value = null;
    this.distance = 0;
    this.count = 0;

    if (this.cursor.value) {
      this.cursor.value.style.marginLeft = "0px";
      this.cursor.value.style.display = "none";
    }
    if (this.label.value) {
      this.label.value.style.marginLeft = "0px";
      this.label.value.style.top = "0px";
      this.label.value.style.display = "none";
    }

    this.viewer.scene.requestRender();
  }
}

export default Section;
