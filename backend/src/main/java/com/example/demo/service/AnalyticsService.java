package com.example.demo.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

import com.example.demo.entity.Event;
import com.example.demo.entity.GateLog;
import com.example.demo.entity.Ticket;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.EventRepository;
import com.example.demo.repository.GateLogRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.TicketRepository;

@Service
public class AnalyticsService {

    private final SystemUserRepository systemUserRepository;

    private final EventRepository eventRepository;

    private final TicketRepository ticketRepository;

    private final GateLogRepository gateLogRepository;

    public AnalyticsService(SystemUserRepository systemUserRepository,
                            EventRepository eventRepository,
                            TicketRepository ticketRepository,
                            GateLogRepository gateLogRepository) {
        this.systemUserRepository = systemUserRepository;
        this.eventRepository = eventRepository;
        this.ticketRepository = ticketRepository;
        this.gateLogRepository = gateLogRepository;
    }

    public Map<String, Object> getSystemStats() {

        Map<String, Object> stats = new HashMap<>();

        stats.put("totalUsers", systemUserRepository.count());
        stats.put("totalEvents", eventRepository.count());
        stats.put("totalTickets", ticketRepository.count());
        stats.put("totalGateAttempts", gateLogRepository.count());

        double totalRevenue = ticketRepository.findAll().stream()
                .map(Ticket::getTier)
                .filter(tier -> tier != null && tier.getPrice() != null)
                .mapToDouble(tier -> tier.getPrice())
                .sum();

        stats.put("totalRevenue", totalRevenue);

        return stats;
    }

    public Map<String, Object> attendance(Long eventId) {

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));

        List<Ticket> tickets = ticketRepository.findByEvent_Id(eventId);
        List<GateLog> logs = gateLogRepository.findByTicket_Event_Id(eventId);

        long sold = tickets.size();
        long admitted = tickets.stream().filter(t -> t.getCheckedInAt() != null).count();
        long denied = logs.stream().filter(l -> "DENIED".equals(l.getStatus())).count();

        Map<String, long[]> perTier = new LinkedHashMap<>();
        for (Ticket t : tickets) {
            String name = t.getTier() == null ? "Unknown" : t.getTier().getTierName();
            long[] row = perTier.computeIfAbsent(name, k -> new long[3]);
            row[0] += 1;
            if (t.getCheckedInAt() != null) {
                row[1] += 1;
            }
            row[2] = t.getTier() == null || t.getTier().getCapacity() == null ? 0 : t.getTier().getCapacity();
        }
        List<Map<String, Object>> tiers = new ArrayList<>();
        perTier.forEach((name, row) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("tierName", name);
            m.put("sold", row[0]);
            m.put("admitted", row[1]);
            m.put("capacity", row[2]);
            tiers.add(m);
        });

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("eventId", event.getId());
        out.put("title", event.getTitle());
        out.put("startTime", event.getStartTime());
        out.put("sold", sold);
        out.put("admitted", admitted);
        out.put("noShow", sold - admitted);
        out.put("denied", denied);
        out.put("scans", logs.size());
        out.put("tiers", tiers);
        return out;
    }

    public Map<String, Object> sales() {

        List<Ticket> tickets = ticketRepository.findAll();

        Map<String, double[]> byTier = new LinkedHashMap<>();
        Map<LocalDate, long[]> byDay = new TreeMap<>();
        for (Ticket t : tickets) {
            String name = t.getTier() == null ? "Unknown" : t.getTier().getTierName();
            double price = t.getTier() == null || t.getTier().getPrice() == null ? 0 : t.getTier().getPrice();
            double[] row = byTier.computeIfAbsent(name, k -> new double[2]);
            row[0] += 1;
            row[1] += price;
            if (t.getPurchaseTime() != null) {
                byDay.computeIfAbsent(t.getPurchaseTime().toLocalDate(), k -> new long[1])[0] += 1;
            }
        }

        List<Map<String, Object>> tiers = new ArrayList<>();
        byTier.forEach((name, row) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("tierName", name);
            m.put("sold", (long) row[0]);
            m.put("revenue", row[1]);
            tiers.add(m);
        });
        List<Map<String, Object>> days = new ArrayList<>();
        byDay.forEach((day, row) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("day", day.toString());
            m.put("sold", row[0]);
            days.add(m);
        });

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("byTier", tiers);
        out.put("byDay", days);
        return out;
    }
}
