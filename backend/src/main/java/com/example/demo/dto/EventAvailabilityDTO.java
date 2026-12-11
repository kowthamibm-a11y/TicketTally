package com.example.demo.dto;

import java.util.List;

public class EventAvailabilityDTO {

    private Long eventId;

    private String title;

    private String status;

    private Integer totalSeats;

    private Integer totalSold;

    private Integer totalRemaining;

    private List<TierAvailabilityDTO> tiers;

    public EventAvailabilityDTO() {
    }

    public EventAvailabilityDTO(Long eventId,
                                String title,
                                String status,
                                Integer totalSeats,
                                Integer totalSold,
                                Integer totalRemaining,
                                List<TierAvailabilityDTO> tiers) {

        this.eventId = eventId;
        this.title = title;
        this.status = status;
        this.totalSeats = totalSeats;
        this.totalSold = totalSold;
        this.totalRemaining = totalRemaining;
        this.tiers = tiers;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Integer getTotalSeats() {
        return totalSeats;
    }

    public void setTotalSeats(Integer totalSeats) {
        this.totalSeats = totalSeats;
    }

    public Integer getTotalSold() {
        return totalSold;
    }

    public void setTotalSold(Integer totalSold) {
        this.totalSold = totalSold;
    }

    public Integer getTotalRemaining() {
        return totalRemaining;
    }

    public void setTotalRemaining(Integer totalRemaining) {
        this.totalRemaining = totalRemaining;
    }

    public List<TierAvailabilityDTO> getTiers() {
        return tiers;
    }

    public void setTiers(List<TierAvailabilityDTO> tiers) {
        this.tiers = tiers;
    }
}
