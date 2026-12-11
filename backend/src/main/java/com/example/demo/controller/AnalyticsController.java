package com.example.demo.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.service.AnalyticsService;

import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@Tag(name = "7. Analytics", description = "Headline numbers for the dashboard")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(
            AnalyticsService analyticsService) {

        this.analyticsService = analyticsService;
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Dashboard summary",
               description = "User, event, ticket, gate and revenue totals. "
                           + "Admins and organisers only.")
    public Map<String,Object> summary() {

        return analyticsService.getSystemStats();
    }

    @GetMapping("/attendance/{eventId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Attendance for one event",
               description = "Sold, admitted, no-show and denied counts, with a per-tier breakdown")
    public Map<String, Object> attendance(@PathVariable Long eventId) {
        return analyticsService.attendance(eventId);
    }

    @GetMapping("/sales")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Sales breakdown", description = "Revenue by tier and tickets sold per day")
    public Map<String, Object> sales() {
        return analyticsService.sales();
    }
}
