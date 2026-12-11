package com.example.demo.controller;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.dto.PurchaseRequestDto;
import com.example.demo.dto.TicketDTO;
import com.example.demo.dto.TicketUpdateRequestDto;
import com.example.demo.entity.Ticket;
import com.example.demo.service.AuthService;
import com.example.demo.service.TicketService;

import java.util.List;

@RestController
@RequestMapping("/api/purchase")
@Tag(name = "3. Tickets & Purchases", description = "Buy, list, edit and cancel tickets")
public class PurchaseController {

    private final TicketService ticketService;

    private final AuthService authService;

    public PurchaseController(TicketService ticketService, AuthService authService) {
        this.ticketService = ticketService;
        this.authService = authService;
    }

    private Long callerId(Authentication authentication) {
        return authService.getAccountByLogin(authentication.getName()).getId();
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "My tickets",
               description = "Every ticket belonging to the signed-in account. "
                           + "The buyer is taken from your token, so there is "
                           + "nothing to fill in - press Execute.")
    public ResponseEntity<List<Ticket>> getMyTickets(Authentication authentication) {

        return ResponseEntity.ok(
                ticketService.getTicketEntitiesByUser(callerId(authentication))
        );
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Any user's tickets (staff)",
               description = "Every ticket belonging to one user. Admins and "
                           + "organisers only - use GET /api/purchase/my to see "
                           + "your own.")
    public ResponseEntity<List<Ticket>> getUserTickets(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                ticketService.getTicketEntitiesByUser(userId)
        );
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @Operation(summary = "All tickets (admin)", description = "The full inventory; SYSTEM_ADMIN only")
    public ResponseEntity<List<Ticket>> getAllTickets() {
        return ResponseEntity.ok(
                ticketService.getAllTickets()
        );
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Buy a ticket",
               description = "Reduces the tier's remaining seats by one.\n\n"
                           + "**`tierId` is the tier's number inside its event, and it is "
                           + "the same for every event:**\n\n"
                           + "| tierId | tier | price | seats |\n"
                           + "|---|---|---|---|\n"
                           + "| `1` | VIP | 150.00 | 5 |\n"
                           + "| `2` | Standard | 75.00 | 20 |\n"
                           + "| `3` | Economy | 30.00 | 50 |\n\n"
                           + "Event 1 tier 1, event 5 tier 1 and event 12 tier 1 are all "
                           + "that event's VIP. Only `eventId` changes between events - "
                           + "you never have to look a number up first.\n\n"
                           + "This is deliberately NOT the `ticket_tiers` row number. Row "
                           + "numbers are unique across the whole table, so they differ "
                           + "from event to event and no example could ever be right for "
                           + "more than one event. They are an internal detail and are "
                           + "never accepted or returned here.\n\n"
                           + "`GET /api/events/{id}/tiers` shows the same numbers together "
                           + "with the price and the seats left in each.\n\n"
                           + "**What the errors mean:**\n"
                           + "- `400 Event N has no tier number M` - the event exists but "
                           + "has no such tier. They are numbered from 1, so 0 always "
                           + "fails; the message lists the numbers that event really has.\n"
                           + "- `404 Event not found with id: N` - no event has that id.\n"
                           + "- `400 Event is required` - a tierId on its own is "
                           + "meaningless; send the eventId with it.\n"
                           + "- `400 Tickets sold out for this tier` - remaining hit zero.\n\n"
                           + "The buyer is taken from your token - the ticket is always "
                           + "yours. Staff booking on somebody else's behalf use "
                           + "`POST /api/purchase/manual`.")
    public ResponseEntity<TicketDTO> purchase(
            @RequestBody PurchaseRequestDto dto,
            Authentication authentication) {

        Long userId = callerId(authentication);

        TicketDTO ticketDto = new TicketDTO();
        ticketDto.setEventId(dto.getEventId());
        ticketDto.setTierId(dto.getTierId());
        ticketDto.setSeatLabel(dto.getSeatLabel());
        ticketDto.setUserId(userId);

        return ResponseEntity.ok(
                ticketService.purchaseTicket(ticketDto)
        );
    }

    @PostMapping("/batch")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Buy several seats at once",
               description = "The whole booking in one transaction: send `eventId`, "
                           + "`tierId` and a `seatLabels` list.\n\n"
                           + "**Either every seat is booked or none is.** If the "
                           + "fourth seat is taken while you were choosing, the first "
                           + "three are rolled back too - seat counts included - and "
                           + "nothing is left half bought for you to cancel by hand. "
                           + "Buying four seats through `POST /api/purchase` four "
                           + "times has no such promise.\n\n"
                           + "`tierId` means the same thing as everywhere else: the "
                           + "tier's number inside its event (1 = VIP, 2 = Standard, "
                           + "3 = Economy).\n\n"
                           + "**What the errors mean:**\n"
                           + "- `400 Pick at least one seat` - `seatLabels` was empty "
                           + "or missing.\n"
                           + "- `400 A single booking is limited to 10 seats` - ask "
                           + "for fewer, or book twice.\n"
                           + "- `400 Seat S7 is already taken` - somebody got there "
                           + "first; nothing in this booking was kept.\n"
                           + "- `400 Seat S7 is not in the Standard tier` - the label "
                           + "does not belong to that tier.\n\n"
                           + "The buyer is taken from your token, so the tickets are "
                           + "always yours.")
    public ResponseEntity<List<TicketDTO>> purchaseSeats(
            @RequestBody PurchaseRequestDto dto,
            Authentication authentication) {

        return ResponseEntity.ok(
                ticketService.purchaseSeats(
                        dto.getEventId(),
                        dto.getTierId(),
                        dto.getSeatLabels(),
                        callerId(authentication))
        );
    }

    @PostMapping("/manual")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Manual booking (staff)",
               description = """
                       Book a seat on a guest's behalf.

                       Only `eventId`, `tierId`, `userId` and `serialNumber` are read. \
                       `eventId` and `tierId` are both required: a tierId is the tier's \
                       number inside its event (1 = VIP, 2 = Standard, 3 = Economy), so \
                       it cannot be resolved without the event. The price comes from the \
                       tier, never from the request.

                       Leave `serialNumber` out and a unique `TKT-...` barcode is \
                       generated. Leave `userId` out to book a seat with no account \
                       attached. `purchaseTime` is read from the server clock, and \
                       `id`, `eventTitle`, `tierName` and `holderName` are filled in \
                       from the rows involved.""")
    public ResponseEntity<TicketDTO> manualBook(
            @RequestBody TicketDTO dto) {

        return ResponseEntity.ok(
                ticketService.purchaseTicket(dto)
        );
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER')")
    @Operation(summary = "Update a ticket (staff)",
               description = "Correct a ticket that has already been sold: its "
                           + "**serial number**, its **owner**, or both. Those are "
                           + "the only two things this endpoint changes.\n\n"
                           + "**Only the fields you send are changed.** Leave one out "
                           + "and it keeps its current value. Sending `{}` changes "
                           + "nothing.\n\n"
                           + "**Get the ticket id first** from `GET /api/purchase/all` "
                           + "(admin) or `GET /api/purchase/user/{userId}`. It is the "
                           + "`id` field - not the serial number.\n\n"
                           + "**The seat never moves.** The event, the tier and the "
                           + "purchase time are fixed at the moment of sale and cannot "
                           + "be sent in at all. To put a guest in a different tier or "
                           + "a different event, cancel this ticket with "
                           + "`DELETE /api/purchase/{id}` - which returns the seat - "
                           + "and buy the right one, so `remainingQuantity` is only "
                           + "ever moved by the endpoints that own it.\n\n"
                           + "The **reply is the whole ticket**, event and tier "
                           + "included, even though neither can be sent in.\n\n"
                           + "**What the errors mean:**\n"
                           + "- `404 Ticket not found with id: N` - no ticket has that "
                           + "id. Ids start at 1, so 0 always fails.\n"
                           + "- `404 User not found with id: N` - the userId you sent "
                           + "names nobody. Nothing was changed.\n"
                           + "- `409` - the serialNumber you sent already belongs to a "
                           + "different ticket. Serial numbers are unique.\n"
                           + "- `403` - your token is valid but your role is not "
                           + "SYSTEM_ADMIN or EVENT_ORGANIZER.")
    public ResponseEntity<TicketDTO> update(
            @Parameter(description = "Row number of the ticket to correct - the \"id\" "
                                   + "field, not the serial number. Find it with "
                                   + "GET /api/purchase/all.",
                       example = "1")
            @PathVariable Long id,
            @RequestBody TicketUpdateRequestDto dto) {

        return ResponseEntity.ok(
                ticketService.updateTicket(id, dto)
        );
    }

    @PostMapping("/{id}/transfer")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Transfer a ticket",
               description = "Give one of your unused tickets to another account by email. "
                           + "The buyer and the name at the door both move.")
    public ResponseEntity<Ticket> transfer(
            @PathVariable Long id,
            @RequestBody java.util.Map<String, String> body,
            Authentication authentication) {

        return ResponseEntity.ok(
                ticketService.transferTicket(id, callerId(authentication), body.get("email")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','EVENT_ORGANIZER') "
                + "or @ticketService.isTicketOwner(#id, @authService.getAccountByLogin(authentication.name).id)")
    @Operation(summary = "Cancel a ticket",
               description = "Deletes the ticket and returns its seat to the pool.\n\n"
                           + "**Get the ticket id first** from `GET /api/purchase/all` "
                           + "(admin) or `GET /api/purchase/user/{userId}`. It is the "
                           + "`id` field - not the serial number.\n\n"
                           + "**What happens, in order:**\n"
                           + "1. `remainingQuantity` on the ticket's tier goes UP by "
                           + "one, putting the seat back on sale.\n"
                           + "2. Any gate-scan records pointing at this ticket let go "
                           + "of it, but the log rows are KEPT - somebody really did "
                           + "walk through that door, and cancelling the ticket "
                           + "afterwards does not un-happen it.\n"
                           + "3. The ticket row is deleted.\n\n"
                           + "All three are one transaction, so the seat can never be "
                           + "returned without the ticket also going, or the reverse.\n\n"
                           + "**Success is `204 No Content`** - an empty body is the "
                           + "correct answer, not a failure. There is nothing sensible "
                           + "to send back about a ticket that no longer exists.\n\n"
                           + "**What the errors mean:**\n"
                           + "- `404 Ticket not found with id: N` - no ticket has that "
                           + "id. Cancelling twice gives this the second time, because "
                           + "the row is already gone.\n"
                           + "- `403` - your token is valid but your role is not "
                           + "SYSTEM_ADMIN or EVENT_ORGANIZER.")
    public ResponseEntity<Void> cancelTicket(
            @Parameter(description = "Row number of the ticket to cancel - the \"id\" "
                                   + "field, not the serial number. Find it with "
                                   + "GET /api/purchase/all.",
                       example = "1")
            @PathVariable Long id) {

        ticketService.cancelTicket(id);

        return ResponseEntity.noContent().build();
    }
}
