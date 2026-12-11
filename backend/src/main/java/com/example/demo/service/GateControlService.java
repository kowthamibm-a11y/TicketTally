package com.example.demo.service;

import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.example.demo.entity.GateLog;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.Ticket;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.exception.TooManyRequestsException;
import com.example.demo.repository.GateLogRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.TicketRepository;

@Service
public class GateControlService {

    private final GateLogRepository gateLogRepository;

    private final TicketRepository ticketRepository;

    private final SystemUserRepository systemUserRepository;

    /* who is on the other end of each stream: staff see every scan, a holder
       only hears about their own tickets, and nobody gets the entity graph */
    private record Listener(SseEmitter emitter, String login, boolean staff) {
    }

    private final List<Listener> listeners = new CopyOnWriteArrayList<>();

    // ponytail: in-memory per-controller window; move to Redis if the gate ever runs on more than one node
    private final Map<Long, Deque<Long>> recentScans = new ConcurrentHashMap<>();
    private static final int SCAN_LIMIT = 30;
    private static final long SCAN_WINDOW_MS = 10_000;

    public GateControlService(GateLogRepository gateLogRepository,
                              TicketRepository ticketRepository,
                              SystemUserRepository systemUserRepository) {
        this.gateLogRepository = gateLogRepository;
        this.ticketRepository = ticketRepository;
        this.systemUserRepository = systemUserRepository;
    }

    @Transactional
    public GateLog.ScanResult processEntry(String serialNumber, String scannedBy) {

        SystemUser controller = systemUserRepository.findByEmail(scannedBy)
                .or(() -> systemUserRepository.findByUsername(scannedBy))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Gate controller not found: " + scannedBy));

        throttle(controller.getId());

        Optional<Ticket> ticket = ticketRepository.findBySerialNumber(serialNumber);

        GateLog log = new GateLog();
        log.setControllerName(controller.getFullName() != null
                ? controller.getFullName() : controller.getUsername());

        LocalDateTime now = LocalDateTime.now();
        log.setScanTime(now);

        log.setGateId("GATE-" + controller.getId());

        log.setTicket(ticket.orElse(null));
        log.setSerialNumber(serialNumber);

        if (ticket.isEmpty()) {
            return record(log, "DENIED", "Access Denied");
        }

        int claimed = ticketRepository.markCheckedIn(serialNumber, now);

        if (claimed == 0) {
            return record(log, "DENIED", "Already Used");
        }

        return record(log, "VALID", "Valid Ticket");
    }

    private GateLog.ScanResult record(GateLog log, String status, String message) {
        log.setStatus(status);
        log.setMessage(message);
        GateLog saved = gateLogRepository.save(log);
        publish("scan", saved);
        return new GateLog.ScanResult(status, message);
    }

    private void throttle(Long controllerId) {
        long now = System.currentTimeMillis();
        Deque<Long> window = recentScans.computeIfAbsent(controllerId, k -> new ArrayDeque<>());
        synchronized (window) {
            while (!window.isEmpty() && now - window.peekFirst() > SCAN_WINDOW_MS) {
                window.pollFirst();
            }
            if (window.size() >= SCAN_LIMIT) {
                throw new TooManyRequestsException(
                        "Slow down - more than " + SCAN_LIMIT + " scans in "
                        + (SCAN_WINDOW_MS / 1000) + " seconds");
            }
            window.addLast(now);
        }
    }

    public SseEmitter subscribe(String login, boolean staff) {
        SseEmitter emitter = new SseEmitter(30L * 60 * 1000);
        Listener listener = new Listener(emitter, login == null ? "" : login.toLowerCase(), staff);
        listeners.add(listener);
        Runnable drop = () -> listeners.remove(listener);
        emitter.onCompletion(drop);
        emitter.onTimeout(drop);
        emitter.onError(e -> drop.run());
        try {
            emitter.send(SseEmitter.event().name("hello").data("connected"));
        } catch (Exception e) {
            drop.run();
        }
        return emitter;
    }

    public void publish(String type, Object payload) {
        Ticket ticket = payload instanceof GateLog log ? log.getTicket()
                : payload instanceof Ticket t ? t : null;
        SystemUser owner = ticket == null ? null : ticket.getUser();
        String ownerEmail = owner == null || owner.getEmail() == null ? null : owner.getEmail().toLowerCase();
        String ownerName = owner == null || owner.getUsername() == null ? null : owner.getUsername().toLowerCase();

        Map<String, Object> full = lean(type, payload, true);
        Map<String, Object> own = lean(type, payload, false);

        for (Listener l : listeners) {
            boolean mine = ownerEmail != null && (ownerEmail.equals(l.login()) || (ownerName != null && ownerName.equals(l.login())));
            if (!l.staff() && !mine && !"ping".equals(type)) {
                continue;
            }
            try {
                l.emitter().send(SseEmitter.event().name(type).data(l.staff() ? full : own));
            } catch (Exception e) {
                listeners.remove(l);
            }
        }
    }

    private Map<String, Object> lean(String type, Object payload, boolean staff) {
        Map<String, Object> out = new LinkedHashMap<>();
        if (payload instanceof GateLog log) {
            out.put("serialNumber", log.getSerialNumber());
            out.put("status", log.getStatus());
            out.put("scanTime", log.getScanTime());
            if (staff) {
                out.put("message", log.getMessage());
                out.put("gateId", log.getGateId());
                out.put("controllerName", log.getControllerName());
            }
        } else if (payload instanceof Ticket t) {
            out.put("serialNumber", t.getSerialNumber());
            if (staff) {
                out.put("seatLabel", t.getSeatLabel());
            }
        } else if (payload instanceof Map<?, ?> m) {
            m.forEach((k, v) -> out.put(String.valueOf(k), v));
        }
        return out;
    }

    @Scheduled(fixedRate = 20_000)
    public void heartbeat() {
        Map<String, Object> beat = Map.of("at", System.currentTimeMillis());
        for (Listener l : listeners) {
            try {
                l.emitter().send(SseEmitter.event().name("ping").data(beat));
            } catch (Exception e) {
                listeners.remove(l);
            }
        }
    }

    public List<Map<String, Object>> manifest() {
        List<Map<String, Object>> out = new java.util.ArrayList<>();
        for (Ticket t : ticketRepository.findAll()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("serialNumber", t.getSerialNumber());
            row.put("checkedIn", t.getCheckedInAt() != null);
            row.put("seatLabel", t.getSeatLabel());
            row.put("eventTitle", t.getEvent() == null ? null : t.getEvent().getTitle());
            row.put("tierName", t.getTier() == null ? null : t.getTier().getTierName());
            row.put("holderName", t.getHolder() == null ? null : t.getHolder().getFullName());
            out.add(row);
        }
        return out;
    }

    public List<GateLog> getLogs() {
        return gateLogRepository.findAllByOrderByScanTimeDesc();
    }
}
