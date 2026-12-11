package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

public class EventDTO {

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Assigned by the server. On PUT the id in the URL is what counts.")
    private Long id;

    @Schema(description = "The name of the event. Required.", example = "Summer Music Festival")
    private String title;

    @Schema(example = "Grand Arena, NY")
    private String venue;

    @Schema(type = "string", example = "2026-09-15T19:30:00")
    private LocalDateTime startTime;

    @Schema(example = "PUBLISHED", allowableValues = {"PUBLISHED", "DRAFT", "CANCELLED"})
    private String status;

    @Schema(description = "Banner image for the event's booking page.",
            example = "https://example.com/posters/neon-skyline.jpg")
    private String category;

    private String language;

    private String ageRating;

    private Integer durationMinutes;

    private String imageUrl;

    @Schema(description = "What the event is.",
            example = "An open-air night of synth and strings above the harbour.")
    private String description;

    @Schema(description = "Total seats across every tier.", example = "75")
    private Integer totalCapacity;

    @Schema(description = "Seats still on sale across every tier.", example = "70")
    private Integer totalRemaining;

    @Schema(description = "True when no tier has a seat left.", example = "false")
    private Boolean soldOut;

    public EventDTO() {
    }

    public EventDTO(Long id, String title, String venue, LocalDateTime startTime, String status) {
        this.id = id;
        this.title = title;
        this.venue = venue;
        this.startTime = startTime;
        this.status = status;
    }

    public Integer getTotalCapacity() {
        return totalCapacity;
    }

    public void setTotalCapacity(Integer totalCapacity) {
        this.totalCapacity = totalCapacity;
    }

    public Integer getTotalRemaining() {
        return totalRemaining;
    }

    public void setTotalRemaining(Integer totalRemaining) {
        this.totalRemaining = totalRemaining;
    }

    public Boolean getSoldOut() {
        return soldOut;
    }

    public void setSoldOut(Boolean soldOut) {
        this.soldOut = soldOut;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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
}
