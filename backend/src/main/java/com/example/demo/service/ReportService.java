package com.example.demo.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.example.demo.dto.ReportDTO;
import com.example.demo.entity.Report;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.EventRepository;
import com.example.demo.repository.ReportRepository;

@Service
public class ReportService {

    private final ReportRepository reportRepository;

    private final EventRepository eventRepository;

    public ReportService(ReportRepository reportRepository,
                         EventRepository eventRepository) {
        this.reportRepository = reportRepository;
        this.eventRepository = eventRepository;
    }

    public List<ReportDTO> generateAnalyticsReport() {

        return reportRepository.findAll().stream()
                .filter(report -> !"SECURITY".equals(report.getReportType()))
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<ReportDTO> getReportByEventId(Long eventId) {
        return reportRepository.findByEvent_Id(eventId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<Report> getAllReports() {
        return reportRepository.findAll();
    }

    public Report createReport(Report report) {

        report.setId(null);

        if (report.getGeneratedAt() == null) {
            report.setGeneratedAt(LocalDateTime.now());
        }

        if (report.getReportType() == null && report.getType() != null
                && ("ANALYTICS".equals(report.getType())
                    || "SECURITY".equals(report.getType()))) {
            report.setReportType(report.getType());
        }

        requireValidReportType(report.getReportType());
        requireEventExists(report);

        return reportRepository.save(report);
    }

    public Report updateReport(Long id, Report updated) {

        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Report not found with id: " + id));

        if (updated.getName() != null) {
            report.setName(updated.getName());
        }
        if (updated.getType() != null) {
            report.setType(updated.getType());
        }
        if (updated.getReportType() != null) {
            report.setReportType(updated.getReportType());
        }
        if (updated.getContent() != null) {
            report.setContent(updated.getContent());
        }

        requireValidReportType(report.getReportType());

        return reportRepository.save(report);
    }

    public void deleteReport(Long id) {

        if (!reportRepository.existsById(id)) {
            throw new ResourceNotFoundException("Report not found with id: " + id);
        }

        reportRepository.deleteById(id);
    }

    private void requireValidReportType(String reportType) {

        if (reportType != null
                && !"ANALYTICS".equals(reportType)
                && !"SECURITY".equals(reportType)) {

            throw new BusinessValidationException(
                    "Unknown reportType '" + reportType
                            + "'. Use ANALYTICS or SECURITY, or leave it out.");
        }
    }

    private void requireEventExists(Report report) {

        if (report.getEvent() == null || report.getEvent().getId() == null) {
            return;
        }

        Long eventId = report.getEvent().getId();

        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found with id: " + eventId);
        }
    }

    private ReportDTO toDto(Report report) {
        return new ReportDTO(
                report.getId(),
                report.getName(),
                report.getType(),
                report.getReportType(),
                report.getContent(),
                report.getGeneratedAt(),
                report.getEvent() == null ? null : report.getEvent().getId());
    }
}
