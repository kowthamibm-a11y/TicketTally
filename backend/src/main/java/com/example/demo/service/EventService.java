package com.example.demo.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.EventAvailabilityDTO;
import com.example.demo.dto.EventDTO;
import com.example.demo.dto.TierAvailabilityDTO;
import com.example.demo.entity.Event;
import com.example.demo.entity.TicketTier;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.EventRepository;
import com.example.demo.repository.TicketRepository;
import com.example.demo.repository.TicketTierRepository;

@Service
public class EventService {

    private final EventRepository eventRepository;

    private final TicketTierRepository ticketTierRepository;

    private final TicketRepository ticketRepository;

    public EventService(EventRepository eventRepository,
                        TicketTierRepository ticketTierRepository,
                        TicketRepository ticketRepository) {
        this.eventRepository = eventRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.ticketRepository = ticketRepository;
    }

    public static final int    DEFAULT_VIP_CAPACITY       = 5;
    public static final double DEFAULT_VIP_PRICE          = 150.0;

    public static final int    DEFAULT_STANDARD_CAPACITY  = 20;
    public static final double DEFAULT_STANDARD_PRICE     = 75.0;

    public static final int    DEFAULT_ECONOMY_CAPACITY   = 50;
    public static final double DEFAULT_ECONOMY_PRICE      = 30.0;

    public static final int DEFAULT_TOTAL_SEATS =
            DEFAULT_VIP_CAPACITY + DEFAULT_STANDARD_CAPACITY + DEFAULT_ECONOMY_CAPACITY;

    public List<TicketTier> buildDefaultTiers(Event event) {

        List<TicketTier> tiers = new ArrayList<>();

        tiers.add(newTier(event, "VIP",      DEFAULT_VIP_PRICE,      DEFAULT_VIP_CAPACITY));
        tiers.add(newTier(event, "Standard", DEFAULT_STANDARD_PRICE, DEFAULT_STANDARD_CAPACITY));
        tiers.add(newTier(event, "Economy",  DEFAULT_ECONOMY_PRICE,  DEFAULT_ECONOMY_CAPACITY));

        return tiers;
    }

    private TicketTier newTier(Event event, String name, double price, int capacity) {

        TicketTier tier = new TicketTier();

        tier.setEvent(event);
        tier.setTierName(name);
        tier.setPrice(price);
        tier.setCapacity(capacity);

        tier.setRemainingQuantity(capacity);

        return tier;
    }

    public Page<EventDTO> getAllEvents(Pageable pageable) {

        return getAllEvents(pageable, true);
    }

    public Page<EventDTO> getAllEvents(Pageable pageable, boolean includeUnpublished) {

        Page<EventDTO> page = (includeUnpublished
                ? eventRepository.findAll(pageable)
                : eventRepository.findByStatus(Event.EventStatus.PUBLISHED, pageable))
                .map(this::toDto);

        fillAvailability(page.getContent());

        return page;
    }

    private void fillAvailability(List<EventDTO> events) {

        if (events == null || events.isEmpty()) {
            return;
        }

        List<Long> ids = events.stream()
                .map(EventDTO::getId)
                .filter(java.util.Objects::nonNull)
                .toList();

        if (ids.isEmpty()) {
            return;
        }

        Map<Long, int[]> seats = new HashMap<>();

        for (Object[] row : ticketTierRepository.sumSeatsByEventIds(ids)) {
            Long eventId = ((Number) row[0]).longValue();
            int capacity = row[1] == null ? 0 : ((Number) row[1]).intValue();
            int remaining = row[2] == null ? 0 : ((Number) row[2]).intValue();
            seats.put(eventId, new int[] { capacity, remaining });
        }

        for (EventDTO dto : events) {
            int[] totals = seats.get(dto.getId());
            int capacity = totals == null ? 0 : totals[0];
            int remaining = totals == null ? 0 : totals[1];
            dto.setTotalCapacity(capacity);
            dto.setTotalRemaining(remaining);
            dto.setSoldOut(capacity > 0 && remaining == 0);
        }
    }

    public Optional<EventDTO> getEventById(Long id) {

        Optional<EventDTO> found = eventRepository.findById(id).map(this::toDto);

        found.ifPresent(dto -> fillAvailability(List.of(dto)));

        return found;
    }

    @Transactional
    public EventDTO createEvent(EventDTO eventDto) {

        if (eventDto == null || eventDto.getTitle() == null
                || eventDto.getTitle().isBlank()) {
            throw new BusinessValidationException("Event title cannot be blank");
        }

        Event event = toEntity(eventDto);

        event.setId(null);

        Event saved = eventRepository.save(event);

        ticketTierRepository.saveAll(buildDefaultTiers(saved));

        return toDto(saved);
    }

    public EventAvailabilityDTO getEventAvailability(Long eventId) {

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Event not found with id: " + eventId));

        List<TicketTier> tiers = TierNumbering.ordered(
                ticketTierRepository.findByEvent_Id(eventId));

        List<TierAvailabilityDTO> rows = new ArrayList<>();

        int totalSeats = 0;
        int totalSold = 0;
        int totalRemaining = 0;

        for (int i = 0; i < tiers.size(); i++) {

            TicketTier tier = tiers.get(i);

            TierAvailabilityDTO row = new TierAvailabilityDTO(
                    (long) (i + 1),
                    tier.getTierName(),
                    tier.getPrice(),
                    tier.getCapacity(),
                    tier.getRemainingQuantity());

            row.setSeats(SeatLabels.allFor(tier));
            row.setTakenSeats(ticketRepository.findSeatLabelsByTier(tier.getId()));

            rows.add(row);

            if (tier.getCapacity() != null) {
                totalSeats += tier.getCapacity();
            }
            if (tier.getRemainingQuantity() != null) {
                totalRemaining += tier.getRemainingQuantity();
            }
            if (tier.getCapacity() != null && tier.getRemainingQuantity() != null) {
                totalSold += tier.getCapacity() - tier.getRemainingQuantity();
            }
        }

        return new EventAvailabilityDTO(
                event.getId(),
                event.getTitle(),
                event.getStatus() == null ? null : event.getStatus().name(),
                totalSeats,
                totalSold,
                totalRemaining,
                rows);
    }

    public EventDTO updateEvent(Long id, EventDTO updatedDto) {

        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Event not found with id: " + id));

        if (updatedDto.getTitle() != null) {
            event.setTitle(updatedDto.getTitle());
        }
        if (updatedDto.getVenue() != null) {
            event.setVenue(updatedDto.getVenue());
        }
        if (updatedDto.getStartTime() != null) {
            event.setStartTime(updatedDto.getStartTime());
        }
        if (updatedDto.getStatus() != null) {
            event.setStatus(parseStatus(updatedDto.getStatus()));
        }
        if (updatedDto.getImageUrl() != null) {
            event.setImageUrl(updatedDto.getImageUrl());
        }
        if (updatedDto.getDescription() != null) {
            event.setDescription(updatedDto.getDescription());
        }
        if (updatedDto.getCategory() != null) {
            event.setCategory(updatedDto.getCategory());
        }
        if (updatedDto.getLanguage() != null) {
            event.setLanguage(updatedDto.getLanguage());
        }
        if (updatedDto.getAgeRating() != null) {
            event.setAgeRating(updatedDto.getAgeRating());
        }
        if (updatedDto.getDurationMinutes() != null) {
            event.setDurationMinutes(updatedDto.getDurationMinutes());
        }

        return toDto(eventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(Long id) {

        if (!eventRepository.existsById(id)) {
            throw new ResourceNotFoundException("Event not found with id: " + id);
        }

        List<TicketTier> tiers = ticketTierRepository.findByEvent_Id(id);

        long soldTickets = 0;
        for (TicketTier tier : tiers) {
            soldTickets += ticketRepository.countByTier_Id(tier.getId());
        }

        if (soldTickets > 0) {
            throw new BusinessValidationException(
                    "Cannot delete event " + id + ": " + soldTickets
                            + " ticket(s) have been sold for it. Cancel those tickets first.");
        }

        ticketTierRepository.deleteAll(tiers);

        eventRepository.deleteById(id);
    }

    public EventDTO toDto(Event event) {

        EventDTO dto = new EventDTO(
                event.getId(),
                event.getTitle(),
                event.getVenue(),
                event.getStartTime(),
                event.getStatus() == null ? null : event.getStatus().name());

        dto.setImageUrl(event.getImageUrl());
        dto.setDescription(event.getDescription());
        dto.setCategory(event.getCategory());
        dto.setLanguage(event.getLanguage());
        dto.setAgeRating(event.getAgeRating());
        dto.setDurationMinutes(event.getDurationMinutes());

        return dto;
    }

    public Event toEntity(EventDTO dto) {

        Event event = new Event();

        event.setId(dto.getId());
        event.setTitle(dto.getTitle());
        event.setVenue(dto.getVenue());
        event.setStartTime(dto.getStartTime());

        event.setImageUrl(dto.getImageUrl());
        event.setDescription(dto.getDescription());
        event.setCategory(dto.getCategory());
        event.setLanguage(dto.getLanguage());
        event.setAgeRating(dto.getAgeRating());
        event.setDurationMinutes(dto.getDurationMinutes());

        event.setStatus(dto.getStatus() == null
                ? Event.EventStatus.DRAFT
                : parseStatus(dto.getStatus()));

        return event;
    }

    private Event.EventStatus parseStatus(String text) {
        try {
            return Event.EventStatus.valueOf(text.trim().toUpperCase());

        } catch (IllegalArgumentException ex) {
            throw new BusinessValidationException(
                    "Unknown status '" + text + "'. Use one of: DRAFT, PUBLISHED, CANCELLED.");
        }
    }
}
