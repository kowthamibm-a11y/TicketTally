package com.example.demo.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Pattern;

import io.swagger.v3.oas.annotations.media.Schema;

@Entity
@Table(name="reports")
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Assigned by the server. Anything you send here is ignored.")
    private Long id;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Stamped from the server clock when the report is created.")
    private LocalDateTime generatedAt;

    @Pattern(regexp ="ANALYTICS|SECURITY")
    @Schema(description = "Either ANALYTICS or SECURITY. Leave it out and the value of "
                        + "type is copied here when that is one of the two.",
            example = "ANALYTICS",
            allowableValues = {"ANALYTICS", "SECURITY"})
    private String reportType;

    @Schema(description = "The written body of the report.",
            example = "Ticket sales for July closed 12% above target.")
    private String content;

    @Schema(description = "Short human title.", example = "July Ticket Sales")
    private String name;

    @Schema(description = "What the front-end form sends. Same idea as reportType.",
            example = "ANALYTICS",
            allowableValues = {"ANALYTICS", "SECURITY"})
    private String type;

    @ManyToOne
    @JoinColumn(name="event_id")
    @Schema(description = "Which event this report is about. Send ONLY the id of an event "
                        + "that already exists and leave the other fields out. Omit the "
                        + "whole object for a report about no particular event.")
    private Event event;

    public Report(Long id, LocalDateTime generatedAt, @Pattern(regexp = "ANALYTICS|SECURITY") String reportType,
            String content, String name, String type, Event event) {
        this.id = id;
        this.generatedAt = generatedAt;
        this.reportType = reportType;
        this.content = content;
        this.name = name;
        this.type = type;
        this.event = event;
    }

    public Report(){

    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalDateTime getGeneratedAt() {
        return generatedAt;
    }

    public void setGeneratedAt(LocalDateTime generatedAt) {
        this.generatedAt = generatedAt;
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

    public Event getEvent() {
        return event;
    }

    public void setEvent(Event event) {
        this.event = event;
    }

}
