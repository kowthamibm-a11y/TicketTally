package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "The two correctable details of a sold ticket: its serial "
                    + "number and who owns it. Send only the one you are changing "
                    + "- a field left out keeps its current value, and {} changes "
                    + "nothing.")
public class TicketUpdateRequestDto {

    @Schema(description = "The barcode text. Must not already belong to another "
                        + "ticket - serial numbers are unique, and a duplicate is "
                        + "answered with 409. Leave it out to keep the current one.",
            example = "TKT-1A2B3C4D")
    private String serialNumber;

    @Schema(description = "Row number of the person the ticket belongs to. Both "
                        + "the buyer and the name at the door move to this user. "
                        + "User 1 is the seeded admin account, so it always "
                        + "exists. Leave it out to keep the current owner.",
            example = "1")
    private Long userId;

    public TicketUpdateRequestDto() {
    }

    public TicketUpdateRequestDto(String serialNumber, Long userId) {
        this.serialNumber = serialNumber;
        this.userId = userId;
    }

    public String getSerialNumber() {
        return serialNumber;
    }

    public void setSerialNumber(String serialNumber) {
        this.serialNumber = serialNumber;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

}
