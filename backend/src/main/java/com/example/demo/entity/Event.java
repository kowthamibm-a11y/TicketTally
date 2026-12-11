package com.example.demo.entity;

import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

import io.swagger.v3.oas.annotations.media.Schema;

@Entity
@Table(name="events")
public class Event {

    public enum EventStatus{
        PUBLISHED,
        DRAFT,
        CANCELLED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Ignored when creating an event - the server assigns the id. "
                        + "Only used to point at an existing event when this object is "
                        + "nested inside another request, such as a report's event.",
            example = "1")
    private Long id;

    @NotBlank
    @Schema(description = "The name of the event. Required.",
            example = "Summer Music Festival")
    private String title;

    @Schema(example = "Grand Arena, NY")
    private String venue;

    @Schema(type = "string", example = "2026-09-15T19:30:00")
    private LocalDateTime startTime;

    @Enumerated(EnumType.STRING)
    @Schema(example = "PUBLISHED", defaultValue = "PUBLISHED")
    private EventStatus status;

    @Column(length = 2000)
    @Schema(description = "A picture for this event, shown as the banner on its "
                        + "booking page. Any reachable image URL. Left empty, the "
                        + "page falls back to a printed poster drawn from the id.",
            example = "https://example.com/posters/neon-skyline.jpg")
    private String imageUrl;


    @Schema(description = "What kind of event it is.", example = "Music")
    private String category;

    @Schema(description = "The language it runs in.", example = "English")
    private String language;

    @Schema(description = "Who it is suitable for: U, UA or A.", example = "UA")
    private String ageRating;

    @Schema(description = "How long it runs, in minutes.", example = "150")
    private Integer durationMinutes;

    @Column(length = 4000)
    @Schema(description = "What the event is. Shown under the banner.",
            example = "An open-air night of synth and strings above the harbour.")
    private String description;

    @OneToMany(mappedBy ="event")
    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Built by the server: every new event gets VIP, Standard and "
                        + "Economy tiers automatically. Anything you send here is ignored - "
                        + "read the real tiers back from GET /api/events/{id}/tiers.")
    private List<TicketTier> tiers;


    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getAgeRating() {
        return ageRating;
    }

    public void setAgeRating(String ageRating) {
        this.ageRating = ageRating;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Event(Long id, @NotBlank String title, String venue, LocalDateTime startTime, EventStatus status,
            List<TicketTier> tiers) {
        this.id = id;
        this.title = title;
        this.venue = venue;
        this.startTime = startTime;
        this.status = status;
        this.tiers = tiers;
    }

    public Event(){

    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getVenue() {
        return venue;
    }

    public void setVenue(String venue) {
        this.venue = venue;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalDateTime startTime) {
        this.startTime = startTime;
    }

    public EventStatus getStatus() {
        return status;
    }

    public void setStatus(EventStatus status) {
        this.status = status;
    }

    public List<TicketTier> getTiers() {
        return tiers;
    }

    public void setTiers(List<TicketTier> tiers) {
        this.tiers = tiers;
    }

}
