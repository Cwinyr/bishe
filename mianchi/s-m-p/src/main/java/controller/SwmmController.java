package controller;

import com.example.smp.dto.RunRequest;
import com.example.smp.swmm.SwmmRunService;
import com.example.smp.swmm.SwmmProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/swmm")
@CrossOrigin(origins = "*")
public class SwmmController {
    private final SwmmRunService service;
    private final SwmmProperties props;
    public SwmmController(SwmmRunService s, SwmmProperties p){ this.service = s; this.props = p; }

    @PostMapping("/run")
    public ResponseEntity<Map<String, Object>> run(@RequestBody RunRequest req) {
        try {
            String runId = service.run(req);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("runId", runId);
            response.put("message", "SWMM模拟运行成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping("/{runId}/inp")
    public ResponseEntity<byte[]> downloadInp(@PathVariable String runId) {
        try {
            Path inpPath = Path.of(props.getWorkdir(), runId, "run.inp");
            byte[] content = Files.readAllBytes(inpPath);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=run.inp")
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(content);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{runId}/rpt")
    public ResponseEntity<byte[]> downloadRpt(@PathVariable String runId) {
        try {
            Path rptPath = Path.of(props.getWorkdir(), runId, "run.rpt");
            byte[] content = Files.readAllBytes(rptPath);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=run.rpt")
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(content);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{runId}/out")
    public ResponseEntity<byte[]> downloadOut(@PathVariable String runId) {
        try {
            Path outPath = Path.of(props.getWorkdir(), runId, "run.out");
            byte[] content = Files.readAllBytes(outPath);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=run.out")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(content);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
