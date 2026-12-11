package com.example.demo.controller;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.entity.Report;
import com.example.demo.service.ReportService;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@Tag(name = "6. Reports", description = "Analytics and security report documents")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "List reports",
               description = "Every report in the archive. Admins and organisers only.")
    public ResponseEntity<List<Report>> getReports() {
        return ResponseEntity.ok(reportService.getAllReports());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Create a report",
               description = """
                       The `id` and `generatedAt` fields are filled in by the server, \
                       so leave them out.

                       To attach the report to an event, send `event` with only the \
                       `id` of an event that already exists - for example \
                       `"event": { "id": 1 }` - and drop the other event fields. \
                       Omit `event` entirely for a report about no particular event; \
                       sending an event object with no `id` fails.

                       `type` and `reportType` mean the same thing. Filling in either \
                       one is enough: when `reportType` is left out, `type` is copied \
                       into it provided it reads ANALYTICS or SECURITY.""")
    public ResponseEntity<Report> create(
            @RequestBody Report report) {

        return ResponseEntity.ok(reportService.createReport(report));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Update a report", description = "Only the fields you send are changed")
    public ResponseEntity<Report> update(
            @PathVariable Long id,
            @RequestBody Report report) {

        return ResponseEntity.ok(reportService.updateReport(id, report));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Delete a report", description = "Admins and organisers only")
    public ResponseEntity<Void> deleteReport(
            @PathVariable Long id) {

        reportService.deleteReport(id);

        return ResponseEntity.noContent().build();
    }
}
