package com.example.demo.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

@Entity
@Table(name = "tickets",
       uniqueConstraints = @UniqueConstraint(
               name = "uk_ticket_seat_per_tier",
               columnNames = { "tier_id", "seat_label" }))
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(unique = true)
    private String serialNumber;

    @Column(name = "seat_label")
    private String seatLabel;

    private LocalDateTime purchaseTime;

    private LocalDateTime checkedInAt;

    @ManyToOne
    @JoinColumn(name = "event_id")
    private Event event;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private SystemUser user;

    @ManyToOne
    @JoinColumn(name = "tier_id")
    private TicketTier tier;

    @ManyToOne
    @JoinColumn(name = "holder_id")
    private SystemUser holder;

    public Ticket() {
    }

    public Ticket(Long id, String serialNumber,
                  LocalDateTime purchaseTime,
                  Event event,
                  SystemUser user,
                  TicketTier tier,
                  SystemUser holder) {

        this.id = id;
        this.serialNumber = serialNumber;
        this.purchaseTime = purchaseTime;
        this.event = event;
        this.user = user;
        this.tier = tier;
        this.holder = holder;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSerialNumber() {
        return serialNumber;
    }

    public void setSerialNumber(String serialNumber) {
        this.serialNumber = serialNumber;
    }

    public LocalDateTime getPurchaseTime() {
        return purchaseTime;
    }

    public void setPurchaseTime(LocalDateTime purchaseTime) {
        this.purchaseTime = purchaseTime;
    }

    public LocalDateTime getCheckedInAt() {
        return checkedInAt;
    }

    public void setCheckedInAt(LocalDateTime checkedInAt) {
        this.checkedInAt = checkedInAt;
    }

    public Event getEvent() {
        return event;
    }

    public void setEvent(Event event) {
        this.event = event;
    }

    public SystemUser getUser() {
        return user;
    }

    public void setUser(SystemUser user) {
        this.user = user;
    }

    public TicketTier getTier() {
        return tier;
    }

    public void setTier(TicketTier tier) {
        this.tier = tier;
    }

    public SystemUser getHolder() {
        return holder;
    }

    public void setHolder(SystemUser holder) {
        this.holder = holder;
    }


    public String getSeatLabel() {
        return seatLabel;
    }

    public void setSeatLabel(String seatLabel) {
        this.seatLabel = seatLabel;
    }
}
