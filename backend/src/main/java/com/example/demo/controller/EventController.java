package com.example.demo.controller;

import org.springframework.data.domain.*;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import org.springdoc.core.annotations.ParameterObject;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.dto.EventAvailabilityDTO;
import com.example.demo.dto.EventDTO;
import com.example.demo.entity.Event;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.service.EventService;

@RestController
@RequestMapping("/api/events")
@Tag(name = "2. Events", description = "Create, browse, edit and delete events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    @SecurityRequirements
    @Operation(summary = "List events (public)",
               description = "Paginated list; no login required. Anonymous and "
                           + "ticket-holder callers see PUBLISHED events only; "
                           + "admins and organizers see drafts too. "
                           + "page is 0-based. sort takes a real field name, "
                           + "e.g. startTime,desc - leave it empty for no sorting.")
    public ResponseEntity<Page<EventDTO>> getEvents(
            @ParameterObject Pageable pageable,
            Authentication authentication) {

        return ResponseEntity.ok(
                eventService.getAllEvents(pageable, isStaff(authentication))
        );
    }

    private boolean isStaff(Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }

        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(role -> role.equals("ROLE_SYSTEM_ADMIN")
                        || role.equals("ROLE_EVENT_ORGANIZER"));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one event", description = "404 if the id does not exist")
    public ResponseEntity<EventDTO> getEvent(
            @PathVariable Long id) {

        return eventService.getEventById(id)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Event not found with id: " + id));
    }

    @GetMapping("/{id}/tiers")
    @Operation(summary = "Seat availability per tier",
               description = "Lists every price tier of one event with its "
                           + "capacity, seats sold and seats remaining. Use the "
                           + "tierId from here as the tierId for POST /api/purchase "
                           + "- that is the id the purchase endpoint needs, and this "
                           + "is the only place to look it up. 404 if the event does "
                           + "not exist; an empty tiers list means the event has no "
                           + "price levels yet and nothing can be bought for it.")
    public ResponseEntity<EventAvailabilityDTO> getEventTiers(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                eventService.getEventAvailability(id)
        );
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Create an event",
               description = """
                       Admins and organisers only.

                       Only `title`, `venue`, `startTime` and `status` are read. \
                       `title` is required.

                       Anything you send as `id` is ignored - the server assigns it. \
                       Seating is not yours to set either: every new event is given \
                       VIP (150.0, 5 seats), Standard (75.0, 20) and Economy (30.0, 50) \
                       automatically. Read the tier ids back from \
                       `GET /api/events/{id}/tiers` before selling a ticket.""")
    public ResponseEntity<EventDTO> createEvent(
            @RequestBody Event event) {

        EventDTO dto = new EventDTO(
                null,
                event.getTitle(),
                event.getVenue(),
                event.getStartTime(),
                event.getStatus() == null ? null : event.getStatus().name()
        );

        return ResponseEntity.ok(
                eventService.createEvent(dto)
        );
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Update an event",
               description = "Only the fields you send are changed. "
                           + "Admins and organisers only.")
    public ResponseEntity<EventDTO> updateEvent(
            @PathVariable Long id,
            @RequestBody EventDTO dto) {

        return ResponseEntity.ok(
                eventService.updateEvent(id, dto)
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Delete an event", description = "Admins and organisers only")
    public ResponseEntity<Void> deleteEvent(
            @PathVariable Long id) {

        eventService.deleteEvent(id);

        return ResponseEntity.noContent().build();
    }
}
