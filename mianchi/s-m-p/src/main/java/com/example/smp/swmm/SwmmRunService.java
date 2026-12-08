package com.example.smp.swmm;

import com.example.smp.dto.*; // ← 如果你的 dto 在 com.example.smp.dto，请改成那个包
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

import static java.nio.file.StandardOpenOption.CREATE;

@Service
public class SwmmRunService {

    private final SwmmProperties props;
    public SwmmRunService(SwmmProperties props){ this.props = props; }

    public String run(RunRequest req) {
        // 0) 基本校验（避免 NPE）
        if (req == null) throw badRequest("请求体为空");
        if (req.rainfall == null || req.rainfall.isEmpty()) throw badRequest("rainfall 不能为空");
        
        // 判断是使用简单模式还是真实管网模式
        boolean useNetwork = (req.network != null && req.network.nodes != null && !req.network.nodes.isEmpty());
        
        if (!useNetwork) {
            // 简单模式：需要单个节点数据
            if (req.s == null || req.j1 == null || req.o1 == null || req.c1 == null || req.x1 == null)
                throw badRequest("最小示例缺少 s/j1/o1/c1/x1 其中一个");
        }

        // 1) 读取模板（并校验资源存在）
        String tpl;
        try (InputStream in = new ClassPathResource("swmm/model_template.inp").getInputStream()) {
            if (in == null) throw internal("未找到模板：classpath:/swmm/model_template.inp（检查目录名是否是 swmm 而不是 swwm）");
            tpl = new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (FileNotFoundException e) {
            throw internal("模板文件不存在：classpath:/swmm/model_template.inp");
        } catch (IOException e) {
            throw internal("读取模板失败：" + e.getMessage());
        }

        // 2) 组装各区块行
        final String tsRows = RowBuilders.buildTimeSeriesRows(req.rainfall);
        
        String subRow, saRow, scsRow, jRow, oRow, cRow, xsRow, coordRow;
        
        if (useNetwork) {
            // 使用真实管网数据
            subRow   = RowBuilders.buildSubcatchmentRows(req.network.nodes);
            saRow    = RowBuilders.buildSubareaRows(req.network.nodes);
            scsRow   = RowBuilders.buildInfiltrationRows(req.network.nodes);
            jRow     = RowBuilders.buildJunctionRows(req.network.nodes);
            oRow     = RowBuilders.buildOutfallRows(req.network.nodes);
            cRow     = RowBuilders.buildConduitRows(req.network.conduits);
            xsRow    = RowBuilders.buildXSectionRows(req.network.conduits);
            coordRow = RowBuilders.buildCoordinateRows(req.network.nodes);
        } else {
            // 使用简单模式（单个节点）
            subRow   = RowBuilders.buildSubcatchmentRow(req.s);
            saRow    = RowBuilders.buildSubareaRow(req.sa);
            scsRow   = RowBuilders.buildSCSRow(req.scs);
            jRow     = RowBuilders.buildJunctionRow(req.j1);
            oRow     = RowBuilders.buildOutfallRow(req.o1);
            cRow     = RowBuilders.buildConduitRow(req.c1);
            xsRow    = RowBuilders.buildXSectionRow(req.x1);
            coordRow = RowBuilders.buildCoordinateRow(req.coordJ1);
        }

        // 3) 占位符替换
        String inp = tpl
                .replace("{{MODEL_TITLE}}", nvl(req.modelTitle, "SWMM Run"))
                .replace("{{START_DATE}}", req.startDate)
                .replace("{{START_TIME}}", req.startTime)
                .replace("{{END_DATE}}",   req.endDate)
                .replace("{{END_TIME}}",   req.endTime)
                .replace("{{REPORT_STEP}}", nvl(req.reportStep, "00:05:00"))
                .replace("{{TIMESERIES_ROWS}}", tsRows)
                .replace("{{SUBCATCHMENT_ROWS}}", subRow)
                .replace("{{SUBAREAS_ROWS}}", saRow)
                .replace("{{INFILTRATION_ROWS}}", scsRow)
                .replace("{{JUNCTION_ROWS}}", jRow)
                .replace("{{OUTFALL_ROWS}}", oRow)
                .replace("{{CONDUIT_ROWS}}", cRow)
                .replace("{{XSECTION_ROWS}}", xsRow)
                .replace("{{COORDINATE_ROWS}}", coordRow);

        // 4) 输出目录与文件
        final String runId = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")) + "-" + UUID.randomUUID().toString().substring(0,8);
        final Path workdir = Paths.get(props.getWorkdir(), runId);
        final Path inpPath = workdir.resolve("run.inp");
        final Path rptPath = workdir.resolve("run.rpt");
        final Path outPath = workdir.resolve("run.out");

        try {
            Files.createDirectories(workdir);
            Files.writeString(inpPath, inp, StandardCharsets.UTF_8, CREATE);
        } catch (IOException e) {
            throw internal("写入运行目录失败：" + workdir + "，" + e.getMessage());
        }

        // 5) 校验 binary 存在
        final Path bin = Paths.get(props.getBinary());
        if (!Files.exists(bin)) {
            throw internal("swmm.binary 路径不存在：" + bin);
        }

        // 6) 调用 runswmm
        List<String> cmd = List.of(bin.toString(), inpPath.toString(), rptPath.toString(), outPath.toString());
        int exit;
        StringBuilder console = new StringBuilder();
        try {
            Process p = new ProcessBuilder(cmd)
                    .directory(workdir.toFile())
                    .redirectErrorStream(true)
                    .start();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    console.append(line).append('\n');
                    System.out.println("[SWMM] " + line);
                }
            }
            exit = p.waitFor();
        } catch (IOException | InterruptedException e) {
            throw internal("调用 SWMM 失败：" + e.getMessage() + "（命令：" + String.join(" ", cmd) + "）");
        }

        // 7) 失败时，把 rpt 前几行/控制台信息返回，方便定位
        if (exit != 0) {
            String rptHead = readHead(rptPath, 80);
            throw internal("SWMM 退出码=" + exit +
                    "。命令：" + String.join(" ", cmd) +
                    "。控制台输出：\n" + console +
                    "\nRPT 头部（截断）:\n" + rptHead);
        }

        // 8) 成功：可选验证 rpt 是否有错误块
        if (!Files.exists(rptPath)) {
            throw internal("SWMM 运行结束但未生成报告文件：" + rptPath);
        }

        return runId;
    }

    // 便捷方法
    private static String nvl(String s, String d){ return (s==null || s.isEmpty()) ? d : s; }
    private static ResponseStatusException badRequest(String msg){
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }
    private static ResponseStatusException internal(String msg){
        return new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, msg);
    }
    private static String readHead(Path p, int maxLines){
        if (p == null || !Files.exists(p)) return "(no rpt)";
        try (BufferedReader br = Files.newBufferedReader(p, StandardCharsets.UTF_8)) {
            StringBuilder sb = new StringBuilder();
            String line; int n=0;
            while ((line = br.readLine()) != null && n++ < maxLines) sb.append(line).append('\n');
            return sb.toString();
        } catch (IOException e) {
            return "(read rpt failed: " + e.getMessage() + ")";
        }
    }
}
