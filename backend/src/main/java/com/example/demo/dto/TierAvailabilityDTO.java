package com.example.demo.dto;

import java.util.ArrayList;
import java.util.List;

public class TierAvailabilityDTO {

    private Long tierId;

    private String tierName;

    private Double price;

    private Integer capacity;

    private Integer sold;

    private Integer remaining;

    private boolean soldOut;

    private List<String> seats = new ArrayList<>();

    private List<String> takenSeats = new ArrayList<>();

    public TierAvailabilityDTO() {
    }

    public TierAvailabilityDTO(Long tierId,
                              String tierName,
                              Double price,
                              Integer capacity,
                              Integer remaining) {

        this.tierId = tierId;
        this.tierName = tierName;
        this.price = price;
        this.capacity = capacity;
        this.remaining = remaining;

        this.sold = (capacity == null || remaining == null)
                ? null
                : capacity - remaining;

        this.soldOut = remaining != null && remaining <= 0;
    }

    public Long getTierId() {
        return tierId;
    }

    public void setTierId(Long tierId) {
        this.tierId = tierId;
    }

    public String getTierName() {
        return tierName;
    }

    public void setTierName(String tierName) {
        this.tierName = tierName;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public Integer getSold() {
        return sold;
    }

    public void setSold(Integer sold) {
        this.sold = sold;
    }

    public Integer getRemaining() {
        return remaining;
    }

    public void setRemaining(Integer remaining) {
        this.remaining = remaining;
    }

    public boolean isSoldOut() {
        return soldOut;
    }

    public void setSoldOut(boolean soldOut) {
        this.soldOut = soldOut;
    }

    public List<String> getSeats() {
        return seats;
    }

    public void setSeats(List<String> seats) {
        this.seats = seats;
    }

    public List<String> getTakenSeats() {
        return takenSeats;
    }

    public void setTakenSeats(List<String> takenSeats) {
        this.takenSeats = takenSeats;
    }
}
