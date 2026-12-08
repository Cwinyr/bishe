import { ref, reactive } from "vue";
import * as Cesium from "cesium";

class Section {
  constructor(option) {
    console.log("Section constructor called with options:", option);

    this.viewer = option.viewer;
    this.canvas = option.canvas; // 期望是 ref 对象
    this.sectionContainer = option.sectionContainer; // 期望是 ref 对象
    this.cursor = option.cursor;
    this.label = option.label;
    this.isSection = option.isSection;
    this.isShowCanvas = option.isShowCanvas;
    this.selectCoal = option.selectCoal;
    this.clipLabels = option.clipLabels || [];

    // 验证必要参数
    if (!this.viewer) {
      console.error("Viewer is not provided or invalid:", this.viewer);
      throw new Error("Cesium Viewer 未提供或无效");
    }
    if (!this.canvas) {
      console.error("Canvas ref is not provided:", this.canvas);
      throw new Error("Canvas ref 未提供");
    }
    if (!this.sectionContainer) {
      console.error(
        "SectionContainer ref is not provided:",
        this.sectionContainer
      );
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

    this.init();
  }

  init() {
    console.log("Initializing Section...");
    this.clear();
    this.initEventHandler();
  }

  setClipLabels(clipLabels) {
    this.clipLabels = clipLabels;
    console.log("Clip labels updated:", clipLabels);
  }

  initEventHandler() {
    if (this.eventHandler) {
      console.log("Destroying old event handler");
      this.eventHandler.destroy();
    }
    this.eventHandler = new Cesium.ScreenSpaceEventHandler(this.viewer.canvas);
    console.log("New event handler created");
  }

  onDrawPolyline() {
    console.log("onDrawPolyline called");
    this.clear();
    this.viewer.scene.globe.depthTestAgainstTerrain = false;
    this.viewer.canvas.style.cursor = "crosshair";
    let arr = [];
    let isDrawing = true;

    this.initEventHandler();
    let lastClickTime = 0;

    const handleClick = (movement) => {
      if (!isDrawing) {
        console.log("Drawing stopped, ignoring click");
        return;
      }

      const currentTime = Date.now();
      if (currentTime - lastClickTime < 500) {
        console.log("Ignoring rapid click");
        return;
      }
      lastClickTime = currentTime;

      const position = this.viewer.scene.pickPosition(movement.position);
      if (!Cesium.defined(position)) {
        console.warn("Invalid pick position");
        alert("无法拾取位置，请在红色矩形范围内点击（靠近中心）");
        return;
      }

      const cartographic = Cesium.Cartographic.fromCartesian(position);
      const lon = Cesium.Math.toDegrees(cartographic.longitude);
      const lat = Cesium.Math.toDegrees(cartographic.latitude);
      if (lon < 111.69 || lon > 111.71 || lat < 34.79 || lat > 34.81) {
        console.warn("Click outside model range:", lon, lat);
        alert("点击位置超出地质模型范围，请在红色矩形范围内点击");
        return;
      }

      const pickedObjects = this.viewer.scene.drillPick(movement.position, 100);
      let pickedGroundPrimitive = null;
      if (pickedObjects && pickedObjects.length) {
        for (const obj of pickedObjects) {
          if (
            obj &&
            obj.primitive &&
            obj.primitive.constructor === Cesium.GroundPrimitive
          ) {
            pickedGroundPrimitive = obj.primitive;
            break;
          }
        }
      }
      if (!pickedGroundPrimitive) {
        console.warn(
          "No GroundPrimitive picked at position:",
          lon,
          lat,
          "All picked objects:",
          pickedObjects
        );
        alert("未拾取到地质模型，请点击红色矩形内的地质层区域（靠近中心）");
        return;
      }

      console.log(
        "Left click at position:",
        position,
        "Lon:",
        lon,
        "Lat:",
        lat,
        "Picked:",
        pickedGroundPrimitive.id
      );
      arr.push(position);
      console.log("After push, arr:", arr);

      if (arr.length === 1) {
        this.polyline = this.drawPolyline(arr);
        console.log("Started drawing polyline");
      } else if (arr.length === 2) {
        console.log("Finished drawing polyline, starting section");
        this.viewer.canvas.style.cursor = "default";
        isDrawing = false;
        this.eventHandler.destroy();
        this.eventHandler = null;
        this.loading.value = true;
        this.section(arr[0], arr[1]).catch((error) => {
          console.error("Section failed:", error);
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
    console.log("Drawing polyline with positions:", positions);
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
    console.log("Starting section with start:", start, "end:", end);
    if (!Cesium.defined(start) || !Cesium.defined(end)) {
      throw new Error("Invalid start or end position");
    }

    this.isShowCanvas.value = true;
    this.isSection.value = true;
    this.loading.value = true;
    const interval = 5.0;

    this.sectionLineStart.value = start;
    this.sectionLineEnd.value = end;

    console.log(
      "viewer.scene.primitives:",
      this.viewer.scene.primitives._primitives.map((p) => ({
        id: p.id,
        Label: p.Label,
        pmid: p.pmid,
        type: p.constructor.name,
      }))
    );
    console.log("clipLabels:", this.clipLabels);

    let startC, endC;
    try {
      startC = Cesium.Cartographic.fromCartesian(start);
      endC = Cesium.Cartographic.fromCartesian(end);
      if (!startC || !endC || isNaN(startC.longitude) || isNaN(endC.latitude)) {
        throw new Error("Failed to convert positions to Cartographic");
      }
    } catch (error) {
      console.error("Cartographic conversion failed:", error);
      throw new Error("坐标转换失败，请检查输入位置");
    }

    let distance;
    try {
      const geodesic = new Cesium.EllipsoidGeodesic(startC, endC);
      distance = geodesic.surfaceDistance;
      if (isNaN(distance) || distance <= 0 || distance < 50) {
        throw new Error("剖面线距离太短，请选择至少 50 米以上的范围");
      }
    } catch (error) {
      console.error("Geodesic calculation failed:", error);
      throw new Error("距离计算失败，请检查起点和终点");
    }

    let count = Math.round(distance / interval + 0.5);
    count = count > 100 ? 100 : count;
    console.log("Sample count:", count);

    const positions = [];
    for (let i = 0; i <= count; i++) {
      const clipPoint = Cesium.Cartesian3.lerp(
        start,
        end,
        i / count,
        new Cesium.Cartesian3()
      );
      if (!Cesium.defined(clipPoint) || isNaN(clipPoint.x)) {
        console.warn("Invalid clip point at index:", i);
        continue;
      }
      positions.push(clipPoint);
    }
    console.log("Sample positions:", positions);
    if (!positions.length) {
      throw new Error("No valid sample positions generated");
    }

    this.viewer.scene.globe.depthTestAgainstTerrain = true;
    console.log(
      "Depth test enabled:",
      this.viewer.scene.globe.depthTestAgainstTerrain
    );

    const allCrossPromise = this.getCrossPointsPromise(positions);
    try {
      const crossResults = await Promise.all(allCrossPromise);
      console.log("Cross results:", crossResults);
      this.tileSet.length = 0;
      const crossPointsRs = {};
      const crossPointsRe = {};
      let maxHeight = -999999;
      let minHeight = 999999;

      for (let i = 0; i < crossResults.length; i++) {
        const crossResult = crossResults[i] || [];
        if (i % 2 === 0) {
          const index = i / 2;
          crossResult.forEach((crossPositon) => {
            if (!crossPositon?.object?.primitive) {
              console.log(
                "Skipping invalid crossPosition (RayS):",
                crossPositon
              );
              return;
            }
            const primitive = crossPositon.object.primitive;
            const b3dm =
              primitive.id ||
              primitive.Label ||
              primitive.pmid ||
              "unknown_layer";
            console.log(
              `Processing RayS primitive at index ${index}, b3dm: ${b3dm}, clipLabels:`,
              this.clipLabels
            );
            let pnt;
            try {
              pnt = Cesium.Cartographic.fromCartesian(crossPositon.position);
              if (isNaN(pnt.height)) {
                console.warn(
                  "Invalid height for RayS position:",
                  crossPositon.position
                );
                return;
              }
            } catch (error) {
              console.warn(
                "Cartographic conversion failed for RayS position:",
                error
              );
              return;
            }
            if (!(b3dm in crossPointsRs)) {
              crossPointsRs[b3dm] = [];
              this.tileSet.push({
                file: b3dm,
                name: b3dm,
                batchId: primitive.pmid || b3dm,
                color: `rgb(${Math.round(Math.random() * 255)},${Math.round(
                  Math.random() * 255
                )},${Math.round(Math.random() * 255)})`,
                minHeight: 9999,
                maxHeight: -9999,
                volume: 9999,
              });
              this.colorMateria[b3dm] = new Cesium.Color(
                Math.random(),
                Math.random(),
                Math.random(),
                0.7
              );
            }
            crossPointsRs[b3dm].push([index, pnt.height]);
            if (maxHeight < pnt.height) maxHeight = pnt.height;
          });
        } else {
          const index = (i - 1) / 2;
          crossResult.forEach((crossPositon) => {
            if (!crossPositon?.object?.primitive) {
              console.log(
                "Skipping invalid crossPosition (RayE):",
                crossPositon
              );
              return;
            }
            const primitive = crossPositon.object.primitive;
            const b3dm =
              primitive.id ||
              primitive.Label ||
              primitive.pmid ||
              "unknown_layer";
            console.log(
              `Processing RayE primitive at index ${index}, b3dm: ${b3dm}, clipLabels:`,
              this.clipLabels
            );
            let pnt;
            try {
              pnt = Cesium.Cartographic.fromCartesian(crossPositon.position);
              if (isNaN(pnt.height)) {
                console.warn(
                  "Invalid height for RayE position:",
                  crossPositon.position
                );
                return;
              }
            } catch (error) {
              console.warn(
                "Cartographic conversion failed for RayE position:",
                error
              );
              return;
            }
            crossPointsRe[b3dm] = crossPointsRe[b3dm] || [];
            crossPointsRe[b3dm].push([index, pnt.height]);
            if (minHeight > pnt.height) minHeight = pnt.height;
          });
        }
      }
      console.log("crossPointsRs:", crossPointsRs);
      console.log("crossPointsRe:", crossPointsRe);
      if (!Object.keys(crossPointsRs).length) {
        console.warn("No valid cross points found, using fallback logic");
        const fallbackPoints = this.findFallbackPoints(positions);
        console.log("Fallback points:", fallbackPoints);
        if (Object.keys(fallbackPoints).length) {
          for (const [b3dm, points] of Object.entries(fallbackPoints)) {
            crossPointsRs[b3dm] = points.map((p, idx) => [idx, p.height || 0]);
            if (!(b3dm in crossPointsRe)) crossPointsRe[b3dm] = [];
          }
        } else {
          throw new Error("未找到有效交点，请检查地质模型或剖面线位置");
        }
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
    } catch (error) {
      console.error("Section processing failed:", error);
      throw error;
    }
  }

  getCrossPointsPromise(positions) {
    const allPromise = [];
    positions.forEach((position, index) => {
      try {
        const pnt = Cesium.Cartographic.fromCartesian(position);
        if (isNaN(pnt.longitude) || isNaN(pnt.latitude)) {
          console.warn("Invalid cartographic at position index:", index);
          allPromise.push(Promise.resolve([]));
          return;
        }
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
        if (isNaN(directionS.x)) {
          console.warn("Invalid directionS at position index:", index);
          allPromise.push(Promise.resolve([]));
          return;
        }
        const directionE = new Cesium.Cartesian3(
          -directionS.x,
          -directionS.y,
          -directionS.z
        );
        const rayS = new Cesium.Ray(startP, directionS);
        const rayE = new Cesium.Ray(endP, directionE);

        const resultS = this.viewer.scene.pickFromRay(rayS, []);
        const resultE = this.viewer.scene.pickFromRay(rayE, []);
        const resultsS = resultS ? [resultS] : [];
        const resultsE = resultE ? [resultE] : [];

        console.log(
          `Position ${index} (Lon: ${Cesium.Math.toDegrees(
            pnt.longitude
          )}, Lat: ${Cesium.Math.toDegrees(pnt.latitude)})`
        );
        console.log(
          `RayS results for position ${index} (count: ${resultsS.length}):`,
          resultsS.map((r) => ({
            id: r?.object?.primitive?.id,
            Label: r?.object?.primitive?.Label,
            pmid: r?.object?.primitive?.pmid,
            type: r?.object?.primitive?.constructor?.name,
            position: r?.position,
          }))
        );
        console.log(
          `RayE results for position ${index} (count: ${resultsE.length}):`,
          resultsE.map((r) => ({
            id: r?.object?.primitive?.id,
            Label: r?.object?.primitive?.Label,
            pmid: r?.object?.primitive?.pmid,
            type: r?.object?.primitive?.constructor?.name,
            position: r?.position,
          }))
        );

        allPromise.push(Promise.resolve(resultsS), Promise.resolve(resultsE));
      } catch (error) {
        console.warn(
          `getCrossPointsPromise failed for position ${index}:`,
          error
        );
        allPromise.push(Promise.resolve([]));
      }
    });
    return allPromise;
  }

  findFallbackPoints(positions) {
    const fallbackPoints = {};
    positions.forEach((position, index) => {
      const cartographic = Cesium.Cartographic.fromCartesian(position);
      console.log(
        `Fallback: Checking position ${index} (Lon: ${Cesium.Math.toDegrees(
          cartographic.longitude
        )}, Lat: ${Cesium.Math.toDegrees(cartographic.latitude)})`
      );
      const pickedObjects = this.viewer.scene.drillPick(position, 100) || [];
      console.log(
        `drillPick at position ${index} (count: ${pickedObjects.length}):`,
        pickedObjects.map((obj) => ({
          id: obj?.object?.primitive?.id,
          Label: obj?.object?.primitive?.Label,
          pmid: obj?.object?.primitive?.pmid,
          type: obj?.object?.primitive?.constructor?.name,
          position: obj?.position,
        }))
      );
      pickedObjects.forEach((obj) => {
        if (obj && obj.object && obj.object.primitive) {
          const primitive = obj.object.primitive;
          const b3dm =
            primitive.id ||
            primitive.Label ||
            primitive.pmid ||
            "unknown_layer";
          const height =
            Cesium.Cartographic.fromCartesian(obj.position)?.height ||
            -primitive.geometryInstances?.geometry?._extrudedHeight ||
            0;
          console.log(
            `Fallback: Found primitive at position ${index}, b3dm: ${b3dm}, height: ${height}`
          );
          fallbackPoints[b3dm] = fallbackPoints[b3dm] || [];
          fallbackPoints[b3dm].push({ position: obj.position, height });
        }
      });
      if (!pickedObjects.length) {
        const ray = new Cesium.Ray(position, new Cesium.Cartesian3(0, 0, -1));
        const pickResult = this.viewer.scene.pickFromRay(ray, []);
        console.log(
          `pickFromRay at position ${index}:`,
          pickResult
            ? {
                id: pickResult?.object?.primitive?.id,
                Label: pickResult?.object?.primitive?.Label,
                pmid: pickResult?.object?.primitive?.pmid,
                type: pickResult?.object?.primitive?.constructor?.name,
                position: pickResult?.position,
              }
            : "No result"
        );
        if (pickResult && pickResult.object?.primitive) {
          const primitive = pickResult.object.primitive;
          const b3dm =
            primitive.id ||
            primitive.Label ||
            primitive.pmid ||
            "unknown_layer";
          const height =
            Cesium.Cartographic.fromCartesian(pickResult.position)?.height ||
            -primitive.geometryInstances?.geometry?._extrudedHeight ||
            0;
          console.log(
            `Fallback: Found primitive via ray at position ${index}, b3dm: ${b3dm}, height: ${height}`
          );
          fallbackPoints[b3dm] = fallbackPoints[b3dm] || [];
          fallbackPoints[b3dm].push({ position: pickResult.position, height });
        }
      }
    });
    return fallbackPoints;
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
    console.log("tileSet updated:", this.tileSet);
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
    console.log("allFinished called, rendering section");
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
      console.error("Failed in allFinished:", error);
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
    console.log("makeSection called, rendering canvas");
    console.log(
      "Canvas object:",
      this.canvas,
      "Container object:",
      this.sectionContainer
    );

    // 确保 canvas 和 container 是 ref 对象且有值
    if (
      !this.canvas ||
      !this.canvas.value ||
      !this.sectionContainer ||
      !this.sectionContainer.value
    ) {
      console.error("Canvas or container not initialized:", {
        canvas: this.canvas,
        canvasValue: this.canvas?.value,
        container: this.sectionContainer,
        containerValue: this.sectionContainer?.value,
      });
      alert("画布未初始化，请检查 canvas 和 container 是否正确绑定到 DOM 元素");
      return;
    }

    const canvas = this.canvas.value;
    const container = this.sectionContainer.value;
    console.log(
      "Using canvas element:",
      canvas,
      "container element:",
      container
    );

    if (!canvas || !container) {
      console.error("Canvas or container DOM element is null");
      alert("画布或容器 DOM 元素未找到");
      return;
    }

    canvas.width = container.offsetWidth;
    canvas.height = container.offsetHeight;
    console.log("Canvas size:", canvas.width, canvas.height);

    const context = canvas.getContext("2d");
    if (!context) {
      console.error("Failed to get 2D context");
      alert("无法获取画布上下文");
      return;
    }

    if (isNaN(maxHeight) || isNaN(minHeight)) {
      console.error("Invalid maxHeight or minHeight:", maxHeight, minHeight);
      alert("无效的高度数据，无法渲染剖面");
      return;
    }
    maxHeight = (Math.floor(maxHeight / 10) + 1) * 10;
    minHeight = (Math.floor(minHeight / 10) - 1) * 10;

    const dataWidth = canvas.width - this.blank.value * 2;
    const dataHeight = canvas.height - this.blankY.value * 2;

    this.renderBackground(context, dataWidth, dataHeight);
    if (!Object.keys(crossPointsRs).length) {
      console.warn("No cross points available, skipping render");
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
    console.log("renderCoal called");
    this.allRegions = [];
    const xAvg = width / (count + 1);
    const deltaYMeter = Math.abs(maxHeight - minHeight) / height;
    this.deltaYMeter = deltaYMeter;

    Object.keys(crossPointsRs).forEach((key) => {
      const curRs = crossPointsRs[key] || [];
      const curRe = crossPointsRe[key] || [];
      const tile = this.tileSet.find((x) => x.file === key);
      if (!tile) {
        console.warn(`Tile not found for key: ${key}`);
        return;
      }
      console.log(`Rendering layer: ${key}, Rs:`, curRs, "Re:", curRe);
      context.strokeStyle = tile.color;
      context.fillStyle = tile.color;

      if (!curRs.length || !curRe.length) {
        console.warn(`No cross points for key: ${key}`);
        return;
      }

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
        if (isNaN(xRs) || isNaN(yRs)) {
          console.warn(`Invalid Rs position at index ${i} for key ${key}`);
          return;
        }
        rsPos.push([xRs, yRs]);

        const xRe = Math.round(
          xAvg * curRe[i][0] + xAvg / 2 + this.blank.value
        );
        const yRe = Math.round(
          height - (curRe[i][1] - minHeight) / deltaYMeter + this.blankY.value
        );
        if (isNaN(xRe) || isNaN(yRe)) {
          console.warn(`Invalid Re position at index ${i} for key ${key}`);
          return;
        }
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
        context.stroke();
        context.fill();
        this.allRegions.push({
          pos: savePos,
          name: tile.name,
          file: tile.file,
          minHeight: tile.minHeight,
          maxHeight: tile.maxHeight,
          volume: tile.volume,
        });
        console.log(
          "Region added:",
          this.allRegions[this.allRegions.length - 1]
        );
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
    console.log("renderDistance called with:", { width, height, distance });
    if (!height || isNaN(height)) {
      console.error("Height is invalid in renderDistance:", height);
      return;
    }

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
      cp._planes = [];
      cp.destroy();
    });
    this.clippingPlanesList = [];

    const start = this.sectionLineStart.value;
    const end = this.sectionLineEnd.value;
    if (!start || !end) return;

    this.viewer.scene.primitives._primitives.forEach((model) => {
      if (model.id && this.clipLabels.includes(model.id)) {
        const inverseTransform = this.getInverseTransform(model);
        const clippingPlane = this.createPlane(end, start, inverseTransform);
        const clippingPlanes = new Cesium.ClippingPlaneCollection({
          planes: [clippingPlane],
          edgeWidth: 2.0,
          edgeColor: Cesium.Color.BLACK,
        });
        model.clippingPlanes = clippingPlanes;
        this.clippingPlanesList.push(clippingPlanes);
      }
    });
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

  handleMouseMove(event) {
    if (!this.isSection.value) return;
    if (event.offsetX < this.blank.value || event.offsetY < 0) return;

    if (!this.cursor.value) {
      console.warn("Cursor element is not available");
      return;
    }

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

    const index = Math.ceil(
      ((event.offsetX - this.blank.value) /
        (this.sectionContainer.value.offsetWidth - this.blank.value * 2)) *
        100
    );

    if (this.allRegions.length) {
      for (let i = this.allRegions.length - 1; i >= 0; i--) {
        const region = this.allRegions[i];
        const result = this.isInPolygon(
          [event.offsetX, event.offsetY],
          region.pos
        );
        if (result.inner) {
          this.selectCoal.value.name = region.name;
          const maxHeight = Number(
            this.getMesByIndex(this.crossPointsRs2[region.name], index).toFixed(
              2
            )
          );
          const minHeight = Number(
            this.getMesByIndex(this.crossPointsRe2[region.name], index).toFixed(
              2
            )
          );
          this.selectCoal.value.thickness = (
            (result.height + 1) *
            this.deltaYMeter
          ).toFixed(2);
          this.selectCoal.value.minHeight = region.minHeight;
          this.selectCoal.value.maxHeight = region.maxHeight;
          this.selectCoal.value.thisMaxHeight = maxHeight;
          this.selectCoal.value.thisMinHeight = minHeight;
          this.selectCoal.value.volume = (maxHeight - minHeight).toFixed(2);
          this.label.value.style.marginLeft =
            (this.sectionContainer.value.offsetWidth - event.offsetX < 200
              ? event.offsetX - 200
              : event.offsetX + 10) + "px";
          this.label.value.style.top =
            (event.offsetY > 120 ? event.offsetY - 100 : event.offsetY - 25) +
            "px";
          this.viewer.scene.requestRender();
          return;
        }
      }
    }

    this.selectCoal.value.name = "";
    this.selectCoal.value.thickness = -1;
    this.selectCoal.value.minHeight = -1;
    this.selectCoal.value.maxHeight = -1;
    this.selectCoal.value.thisMaxHeight = -1;
    this.selectCoal.value.thisMinHeight = -1;
    this.selectCoal.value.volume = -1;
    this.viewer.scene.requestRender();
  }

  isInPolygon(checkPoint, polygonPoints) {
    let counter = 0;
    let xInters;
    let p1 = polygonPoints[0];
    const height = [];
    const tolerance = 1.5;

    for (let i = 1; i <= polygonPoints.length; i++) {
      const p2 = polygonPoints[i % polygonPoints.length];
      if (
        checkPoint[0] > Math.min(p1[0], p2[0]) &&
        checkPoint[0] <= Math.max(p1[0], p2[0]) &&
        checkPoint[1] <= Math.max(p1[1], p2[1])
      ) {
        height.push(p2[1]);
        if (p1[0] !== p2[0]) {
          xInters =
            ((checkPoint[0] - p1[0]) * (p2[1] - p1[1])) / (p2[0] - p1[0]) +
            p1[1];
          if (Math.abs(checkPoint[1] - xInters) < tolerance) {
            return { inner: true, height: Math.abs(height[1] - height[0]) };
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
      : { inner: true, height: Math.abs(height[1] - height[0]) };
  }

  getMesByIndex(MList, index) {
    if (!MList || !MList.length) return 0;
    for (const mes of MList) {
      if (mes[0] >= index) return mes[1];
    }
    return MList[MList.length - 1][1];
  }

  clear() {
    console.log("Clearing section");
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
      cp._planes = [];
      cp.destroy();
    });
    this.clippingPlanesList = [];
    this.wallEntitys.forEach((wall) => this.viewer.entities.remove(wall));
    this.wallEntitys = [];
    this.pointEntities.forEach((point) => this.viewer.entities.remove(point));
    this.pointEntities = [];
    this.vlinePositions = [];
    this.groundLinePositions.length = 0;
    this.allRegions = [];
    this.colorMateria = {};
    this.crossPointsRs2 = {};
    this.crossPointsRe2 = {};
    this.deltaYMeter = 0;

    this.viewer.scene.primitives._primitives.forEach((primitive) => {
      if (primitive.clippingPlanes) {
        primitive.clippingPlanes._planes = [];
        primitive.clippingPlanes.destroy();
        primitive.clippingPlanes = null;
      }
    });
    this.viewer.scene.requestRender();
  }
}

export default Section;
