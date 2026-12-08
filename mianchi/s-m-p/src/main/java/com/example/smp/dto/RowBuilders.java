package com.example.smp.dto;

import java.util.List;
import java.util.stream.Collectors;

public class RowBuilders {

    public static String buildTimeSeriesRows(List<RunRequest.TimePoint> list) {
        // 例：RG1_TS  2024-09-01 08:00  12.000
        return list.stream()
                .map(tp -> String.format("RG1_TS  %s  %s  %.3f", tp.date, tp.time, tp.intensity))
                .collect(Collectors.joining("\n"));  // ← 只有一个参数：换行符
    }

    public static String buildSubcatchmentRow(RunRequest.Subcatchment s) {
        // 例：S1 RG1 J1 12.350 65.0 180.0 1.20 0.0
        return String.format("%s %s %s %.3f %.1f %.1f %.2f %.1f",
                s.name, s.raingage, s.outlet, s.areaHa, s.percentImperv, s.width, s.slope, s.curbLen);
    }

    public static String buildSubareaRow(RunRequest.Subarea sa) {
        // 例：S1 0.013 0.240 1.50 7.00 25.0 OUTLET 100
        return String.format("%s %.3f %.3f %.2f %.2f %.1f %s %.0f",
                sa.name, sa.nImperv, sa.nPerv, sa.dstoreImp, sa.dstorePerv,
                sa.percentZeroImp, sa.routeTo, sa.percentRouted);
    }

    public static String buildSCSRow(RunRequest.InfiltrationSCS scs) {
        // 例：S1  88  5
        return String.format("%s  %.0f  %d", scs.name, scs.curveNum, scs.dryDays);
    }

    public static String buildJunctionRow(RunRequest.Junction j) {
        // 例：J1  27.350  3.000  0.000  0.500  50.0
        return String.format("%s  %.3f  %.3f  %.3f  %.3f  %.1f",
                j.name, j.invertElev, j.maxDepth, j.initDepth, j.surDepth, j.aPonded);
    }

    public static String buildOutfallRow(RunRequest.Outfall o) {
        // 例：O1  24.000  FREE
        return String.format("%s  %.3f  %s", o.name, o.invertElev, o.type);
    }

    public static String buildConduitRow(RunRequest.Conduit c) {
        // 例：C1 J1 O1  220.0  0.800  0.013  0 0 0 0
        return String.format("%s %s %s %.1f %.3f %.3f %.3f %.3f %.3f %.3f",
                c.name, c.fromNode, c.toNode, c.length, c.slope, c.roughness,
                c.inOffset, c.outOffset, c.initFlow, c.maxFlow);
    }

    public static String buildXSectionRow(RunRequest.XSection x) {
        // 例：C1 CIRCULAR 0.80 0 0 0 1
        return String.format("%s %s %.2f %.2f %.2f %.2f %d %s",
                x.name, x.shape, x.geom1, x.geom2, x.geom3, x.geom4, x.barrels,
                x.culvert == null ? "" : x.culvert);
    }

    public static String buildCoordinateRow(RunRequest.Coordinate c) {
        // 例：J1 117.144300 34.214500
        return String.format("%s %.6f %.6f", c.node, c.lon, c.lat);
    }
    
    // ========== 新增：支持真实管网数据的批量构建方法 ==========
    
    /**
     * 批量构建汇水区行（从NetworkNode列表）
     */
    public static String buildSubcatchmentRows(List<RunRequest.NetworkNode> nodes) {
        return nodes.stream()
                .filter(n -> "JUNCTION".equals(n.type) && n.area > 0)
                .map(n -> String.format("S%s RG1 %s %.3f %.1f %.1f %.2f %.1f",
                        n.name.substring(1), // S1 from J1
                        n.name,
                        n.area,
                        n.imperv,
                        n.width,
                        0.01, // 默认坡度
                        0.0   // 默认curbLen
                ))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建地表参数行
     */
    public static String buildSubareaRows(List<RunRequest.NetworkNode> nodes) {
        return nodes.stream()
                .filter(n -> "JUNCTION".equals(n.type) && n.area > 0)
                .map(n -> String.format("S%s 0.015 0.1 1.6 4.0 25.0 OUTLET 100",
                        n.name.substring(1)))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建SCS入渗参数行
     */
    public static String buildInfiltrationRows(List<RunRequest.NetworkNode> nodes) {
        return nodes.stream()
                .filter(n -> "JUNCTION".equals(n.type) && n.area > 0)
                .map(n -> String.format("S%s 76.2 3.81 4 7 0",
                        n.name.substring(1)))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建检查井节点行
     */
    public static String buildJunctionRows(List<RunRequest.NetworkNode> nodes) {
        return nodes.stream()
                .filter(n -> "JUNCTION".equals(n.type))
                .map(n -> String.format("%s %.3f %.3f 0.000 0.000 0.0",
                        n.name, n.elevation, n.maxDepth))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建出水口行
     */
    public static String buildOutfallRows(List<RunRequest.NetworkNode> nodes) {
        return nodes.stream()
                .filter(n -> "OUTFALL".equals(n.type))
                .map(n -> String.format("%s %.3f FREE",
                        n.name, n.elevation))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建管道行
     */
    public static String buildConduitRows(List<RunRequest.NetworkConduit> conduits) {
        return conduits.stream()
                .map(c -> String.format("%s %s %s %.1f 0.010 %.4f 0.0 0.0 0.0 0.0",
                        c.name, c.fromNode, c.toNode, c.length, c.roughness))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建断面行
     */
    public static String buildXSectionRows(List<RunRequest.NetworkConduit> conduits) {
        return conduits.stream()
                .map(c -> String.format("%s %s %.2f 0.00 0.00 0.00 1",
                        c.name, c.shape, c.diameter))
                .collect(Collectors.joining("\n"));
    }
    
    /**
     * 批量构建坐标行
     */
    public static String buildCoordinateRows(List<RunRequest.NetworkNode> nodes) {
        return nodes.stream()
                .map(n -> String.format("%s %.6f %.6f",
                        n.name, n.x, n.y))
                .collect(Collectors.joining("\n"));
    }
}
