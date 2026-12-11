package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Which event and which price tier to buy from. Look both ids "
                    + "up with GET /api/events/{id}/tiers first - that endpoint lists "
                    + "every tierId of an event together with how many seats are left.")
public class PurchaseRequestDto {

    @Schema(description = "Row number of the event being bought into. Required: the "
                        + "tierId below is a number INSIDE this event, so \"tier 1\" "
                        + "cannot be resolved without knowing whose tier 1 is meant.",
            example = "5")
    private Long eventId;

    @Schema(description = "Which price tier, as its NUMBER INSIDE THE EVENT: "
                        + "1 = VIP, 2 = Standard, 3 = Economy. The same three numbers "
                        + "work for every event in the system - only the eventId above "
                        + "changes - so nothing has to be looked up first. This is not "
                        + "the ticket_tiers row number, which differs per event and is "
                        + "never used here. Numbering starts at 1, so 0 always fails. "
                        + "GET /api/events/{id}/tiers shows these numbers with the "
                        + "price and seats left in each.",
            example = "1")
    private Long tierId;

    @Schema(description = "Which seat in that tier, as shown on the booking page "
                        + "(V1, S7, E23...). Leave it out and the next free seat "
                        + "in the tier is assigned for you.",
            example = "S7")
    private String seatLabel;

    @Schema(description = "Several seats at once, for POST /api/purchase/batch. "
                        + "Every seat is booked or none is, so a booking can never "
                        + "come back half made. Ignored by POST /api/purchase, "
                        + "which buys the single seatLabel above.",
            example = "[\"S7\", \"S8\"]")
    private List<String> seatLabels;

    public PurchaseRequestDto() {
    }

    public PurchaseRequestDto(Long eventId, Long tierId) {
        this.eventId = eventId;
        this.tierId = tierId;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public Long getTierId() {
        return tierId;
    }

    public void setTierId(Long tierId) {
        this.tierId = tierId;
    }


    public String getSeatLabel() {
        return seatLabel;
    }

    public void setSeatLabel(String seatLabel) {
        this.seatLabel = seatLabel;
    }

    public List<String> getSeatLabels() {
        return seatLabels;
    }

    public void setSeatLabels(List<String> seatLabels) {
        this.seatLabels = seatLabels;
    }
}
