package com.example.smp.dto;

import java.util.List;

public class RunRequest {

    public String modelTitle;
    public String startDate;   // "2024-09-01"
    public String startTime;   // "08:00:00"
    public String endDate;     // "2024-09-01"
    public String endTime;     // "12:00:00"
    public String reportStep;  // "00:05:00"

    // 雨量时序（每5分钟一行）
    public List<TimePoint> rainfall; // name 固定 RG1_TS

    // 子汇/子区/SCS
    public Subcatchment s;     // S1
    public Subarea sa;         // S1 的地表参数
    public InfiltrationSCS scs; // CN 与干旱天数

    // 节点/出水口/管道/断面/坐标
    public Junction j1;
    public Outfall o1;
    public Conduit c1;
    public XSection x1;
    public Coordinate coordJ1;
    
    // 扩展：支持真实管网数据（多个节点和管道）
    public NetworkData network; // 新增：完整的管网数据

    // ===== 内部静态类 =====
    public static class TimePoint {
        public String date;
        public String time;
        public double intensity;
    }

    public static class Subcatchment {
        public String name;
        public String raingage;
        public String outlet;
        public double areaHa;
        public double percentImperv;
        public double width;
        public double slope;
        public double curbLen;
    }

    public static class Subarea {
        public String name;
        public double nImperv;
        public double nPerv;
        public double dstoreImp;
        public double dstorePerv;
        public double percentZeroImp;
        public String routeTo;      // OUTLET / IMPERVIOUS / PERVIOUS
        public double percentRouted;
    }

    public static class InfiltrationSCS {
        public String name;
        public double curveNum;
        public int dryDays;
    }

    public static class Junction {
        public String name;
        public double invertElev;
        public double maxDepth;
        public double initDepth;
        public double surDepth;
        public double aPonded;
    }

    public static class Outfall {
        public String name;
        public double invertElev;
        public String type;    // FREE / NORMAL / FIXED
        public String gated;   // NO/YES（此例未用）
    }

    public static class Conduit {
        public String name;
        public String fromNode;
        public String toNode;
        public double length;
        public double slope;
        public double roughness;
        public double inOffset;
        public double outOffset;
        public double initFlow;
        public double maxFlow;
    }

    public static class XSection {
        public String name;
        public String shape;   // CIRCULAR / RECT_OPEN ...
        public double geom1;
        public double geom2;
        public double geom3;
        public double geom4;
        public int barrels;
        public String culvert; // 可空
    }

    public static class Coordinate {
        public String node;
        public double lon;
        public double lat;
    }
    
    // 新增：完整的管网数据结构
    public static class NetworkData {
        public List<NetworkNode> nodes;
        public List<NetworkConduit> conduits;
    }
    
    public static class NetworkNode {
        public String name;
        public String type; // JUNCTION or OUTFALL
        public double x; // 经度
        public double y; // 纬度
        public double elevation; // 高程
        public double maxDepth; // 最大深度
        public double area; // 汇水面积(ha)
        public double width; // 汇水区宽度
        public double imperv; // 不透水面积百分比
    }
    
    public static class NetworkConduit {
        public String name;
        public String fromNode;
        public String toNode;
        public double length;
        public String shape; // CIRCULAR等
        public double diameter; // 直径(m)
        public double roughness; // 粗糙度
    }
}
