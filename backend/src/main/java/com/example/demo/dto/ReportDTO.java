package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

public class ReportDTO {

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Assigned by the server.")
    private Long id;

    @Schema(description = "Short human title.", example = "July Ticket Sales")
    private String name;

    @Schema(example = "ANALYTICS", allowableValues = {"ANALYTICS", "SECURITY"})
    private String type;

    @Schema(example = "ANALYTICS", allowableValues = {"ANALYTICS", "SECURITY"})
    private String reportType;

    @Schema(example = "Ticket sales for July closed 12% above target.")
    private String content;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Stamped from the server clock.")
    private LocalDateTime generatedAt;

    @Schema(description = "Which event the report is about.", example = "1")
    private Long eventId;

    public ReportDTO() {
    }

    public ReportDTO(Long id, String name, String type, String reportType,
                     String content, LocalDateTime generatedAt, Long eventId) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.reportType = reportType;
        this.content = content;
        this.generatedAt = generatedAt;
        this.eventId = eventId;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getReportType() {
        return reportType;
    }

    public void setReportType(String reportType) {
        this.reportType = reportType;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public LocalDateTime getGeneratedAt() {
        return generatedAt;
    }

    public void setGeneratedAt(LocalDateTime generatedAt) {
        this.generatedAt = generatedAt;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }
}
