package com.example.demo.controller;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.entity.GateLog;

import java.util.List;
import java.util.Map;

import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import com.example.demo.service.GateControlService;

@RestController
@RequestMapping("/api/gate")
@Tag(name = "4. Gate Control", description = "Scanning tickets at the entrance")
public class GateController {

    private final GateControlService gateControlService;

    public GateController(
            GateControlService gateControlService) {

        this.gateControlService = gateControlService;
    }

    @PostMapping("/scan")
    @PreAuthorize("hasAnyRole('GATE_CONTROLLER','SYSTEM_ADMIN')")
    @Operation(summary = "Scan a ticket", description = "Answers VALID or DENIED and always writes a gate log")
    public ResponseEntity<GateLog.ScanResult> scan(
            @RequestParam String serialNumber,
            Authentication authentication) {

        return ResponseEntity.ok(
                gateControlService.processEntry(
                        serialNumber,
                        authentication.getName()
                )
        );
    }

    @GetMapping("/logs")
    @PreAuthorize("hasAnyRole('GATE_CONTROLLER','SYSTEM_ADMIN')")
    @Operation(summary = "Gate log", description = "Every scan ever made, newest first")
    public ResponseEntity<List<GateLog>> logs() {
        return ResponseEntity.ok(gateControlService.getLogs());
    }

    @GetMapping(value = "/stream", produces = "text/event-stream")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Live gate feed",
               description = "Server-sent events. Staff receive every `scan` and `transfer` "
                           + "(serial, status, time, gate); a ticket holder only receives events "
                           + "for tickets they own, reduced to serial and status. `ping` every 20 s.")
    public SseEmitter stream(Authentication authentication) {
        boolean staff = authentication.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_SYSTEM_ADMIN")
                || a.getAuthority().equals("ROLE_EVENT_ORGANIZER")
                || a.getAuthority().equals("ROLE_GATE_CONTROLLER"));
        return gateControlService.subscribe(authentication.getName(), staff);
    }

    @GetMapping("/manifest")
    @PreAuthorize("hasAnyRole('GATE_CONTROLLER','SYSTEM_ADMIN')")
    @Operation(summary = "Offline manifest", description = "Every ticket's serial and used flag, for a gate that may lose the network")
    public ResponseEntity<List<Map<String, Object>>> manifest() {
        return ResponseEntity.ok(gateControlService.manifest());
    }
}
