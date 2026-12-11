package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

public class TicketDTO {

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Assigned by the server. Anything you send here is ignored.")
    private Long id;

    @Schema(description = "Optional. Leave it out and the server generates a unique "
                        + "TKT-... barcode; supply one only when importing pre-printed tickets.")
    private String serialNumber;

    private String seatLabel;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Stamped from the server clock, never taken from the request.")
    private LocalDateTime purchaseTime;

    @Schema(description = "Required: which event the seat is in. A tierId is only a "
                        + "number inside its event, so it cannot be resolved without this.",
            example = "1")
    private Long eventId;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Filled in from the event. Anything you send here is ignored.")
    private String eventTitle;

    @Schema(description = "Required: which price tier, as its NUMBER INSIDE THE EVENT - "
                        + "1 = VIP, 2 = Standard, 3 = Economy. The same three numbers work "
                        + "for every event, so nothing has to be looked up first. This is "
                        + "not the ticket_tiers row number. GET /api/events/{id}/tiers "
                        + "shows these numbers with the seats left in each.",
            example = "1")
    private Long tierId;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Filled in from the tier. Anything you send here is ignored.")
    private String tierName;

    @Schema(description = "Which account the ticket belongs to. Leave it out to book a "
                        + "seat with no account attached.",
            example = "10")
    private Long userId;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Filled in from the account named by userId.")
    private String holderName;

    public TicketDTO() {
    }

    public TicketDTO(Long id, String serialNumber, LocalDateTime purchaseTime,
                     Long eventId, String eventTitle, Long tierId,
                     String tierName, Long userId, String holderName) {
        this.id = id;
        this.serialNumber = serialNumber;
        this.purchaseTime = purchaseTime;
        this.eventId = eventId;
        this.eventTitle = eventTitle;
        this.tierId = tierId;
        this.tierName = tierName;
        this.userId = userId;
        this.holderName = holderName;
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

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getEventTitle() {
        return eventTitle;
    }

    public void setEventTitle(String eventTitle) {
        this.eventTitle = eventTitle;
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

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getHolderName() {
        return holderName;
    }

    public void setHolderName(String holderName) {
        this.holderName = holderName;
    }

    public String getSeatLabel() {
        return seatLabel;
    }

    public void setSeatLabel(String seatLabel) {
        this.seatLabel = seatLabel;
    }
}
