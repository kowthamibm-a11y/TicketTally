package com.example.demo.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dto.TicketDTO;
import com.example.demo.dto.TicketUpdateRequestDto;
import com.example.demo.entity.Event;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.WalletTransaction;
import com.example.demo.repository.WalletTransactionRepository;
import com.example.demo.entity.Ticket;
import com.example.demo.entity.GateLog;
import com.example.demo.entity.TicketTier;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.EventRepository;
import com.example.demo.repository.GateLogRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.TicketRepository;
import com.example.demo.repository.TicketTierRepository;

@Service
public class TicketService {

    private static final int MAX_SEATS_PER_BOOKING = 10;

    private final TicketRepository ticketRepository;

    private final TicketTierRepository ticketTierRepository;

    private final SystemUserRepository systemUserRepository;

    private final GateLogRepository gateLogRepository;

    private final EventRepository eventRepository;

    private final WalletTransactionRepository walletTransactions;
    private final GateControlService gateControl;
    private final TicketMailer mailer;

    public TicketService(TicketRepository ticketRepository,
                         TicketTierRepository ticketTierRepository,
                         SystemUserRepository systemUserRepository,
                         GateLogRepository gateLogRepository,
                         EventRepository eventRepository,
                         WalletTransactionRepository walletTransactions,
                         GateControlService gateControl,
                         TicketMailer mailer) {
        this.ticketRepository = ticketRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.systemUserRepository = systemUserRepository;
        this.gateLogRepository = gateLogRepository;
        this.eventRepository = eventRepository;
        this.walletTransactions = walletTransactions;
        this.gateControl = gateControl;
        this.mailer = mailer;
    }

    public List<TicketDTO> getTicketsByUser(Long userId) {

        return ticketRepository.findByUser_Id(userId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public TicketDTO purchaseTicket(TicketDTO ticketDto) {

        if (ticketDto == null || ticketDto.getTierId() == null) {
            throw new BusinessValidationException("Ticket tier is required");
        }

        TicketTier tier = resolveTier(ticketDto.getEventId(), ticketDto.getTierId());

        requireOnSale(tier.getEvent());

        String seatLabel = chooseSeat(tier, ticketDto.getSeatLabel());

        if (tier.getRemainingQuantity() != null
                && ticketTierRepository.takeOneSeat(tier.getId()) == 0) {
            throw new BusinessValidationException("Tickets sold out for this tier");
        }

        SystemUser user = null;
        if (ticketDto.getUserId() != null) {
            user = systemUserRepository.findById(ticketDto.getUserId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "User not found with id: " + ticketDto.getUserId()));
        }

        if (user != null) {
            debitWallet(user, priceOf(tier), tier);
        }

        Ticket ticket = new Ticket();

        ticket.setSerialNumber(ticketDto.getSerialNumber() != null
                ? ticketDto.getSerialNumber()
                : "TKT-" + UUID.randomUUID());

        ticket.setPurchaseTime(LocalDateTime.now());

        ticket.setEvent(tier.getEvent());

        ticket.setUser(user);
        ticket.setHolder(user);
        ticket.setTier(tier);
        ticket.setSeatLabel(seatLabel);

        return toDto(ticketRepository.save(ticket));
    }

    private double priceOf(TicketTier tier) {
        return tier == null || tier.getPrice() == null ? 0.0 : tier.getPrice();
    }

    private double round(double amount) {
        return Math.round(amount * 100.0) / 100.0;
    }

    /**
     * Money leaves the wallet in the same transaction that takes the seat, so a
     * booking can never charge for a seat it did not get, or hand over a seat it
     * did not charge for. A balance too small to cover the price stops the whole
     * booking here - including the seats already taken earlier in a batch.
     */
    private void debitWallet(SystemUser user, double price, TicketTier tier) {

        if (price <= 0) {
            return;
        }

        double balance = user.getWalletBalance() == null
                ? 0.0
                : user.getWalletBalance();

        if (balance < price) {
            throw new BusinessValidationException(
                    "Wallet balance is " + String.format("%.2f", balance)
                    + " and the " + (tier == null ? "ticket" : tier.getTierName())
                    + " seat costs " + String.format("%.2f", price)
                    + ". Cancel a ticket to free the money up, or pick a cheaper tier.");
        }

        user.setWalletBalance(round(balance - price));

        systemUserRepository.save(user);
        walletTransactions.save(new WalletTransaction(
                user, WalletTransaction.Kind.PURCHASE, -price, user.getWalletBalance(),
                tier == null ? "Ticket" : tier.getTierName() + " seat"));
    }

    @Transactional
    public List<TicketDTO> purchaseSeats(Long eventId, Long tierId,
                                         List<String> seatLabels, Long userId) {

        if (seatLabels == null || seatLabels.isEmpty()) {
            throw new BusinessValidationException("Pick at least one seat");
        }

        if (seatLabels.size() > MAX_SEATS_PER_BOOKING) {
            throw new BusinessValidationException(
                    "A single booking is limited to " + MAX_SEATS_PER_BOOKING
                    + " seats; " + seatLabels.size() + " were asked for.");
        }

        List<TicketDTO> booked = new ArrayList<>();

        for (String seatLabel : seatLabels) {
            TicketDTO ticketDto = new TicketDTO();
            ticketDto.setEventId(eventId);
            ticketDto.setTierId(tierId);
            ticketDto.setSeatLabel(seatLabel);
            ticketDto.setUserId(userId);
            booked.add(purchaseTicket(ticketDto));
        }

        List<Ticket> saved = new ArrayList<>();
        for (TicketDTO dto : booked) {
            ticketRepository.findBySerialNumber(dto.getSerialNumber()).ifPresent(saved::add);
        }
        mailer.sendTickets(saved);

        return booked;
    }

    /**
     * Which seat this ticket is for.
     *
     * A seat can be asked for by name, the way the booking page asks for the
     * one that was tapped; ask for nothing and the next free seat in the tier
     * is taken instead. Both paths refuse a seat that is already sold, and the
     * unique index on (tier, seat) is what settles two buyers reaching for the
     * same seat at the same moment - the loser's whole purchase rolls back,
     * seat count included, because this runs in one transaction.
     */
    private String chooseSeat(TicketTier tier, String requested) {

        List<String> seats = SeatLabels.allFor(tier);

        if (seats.isEmpty()) {
            return null;
        }

        Set<String> taken = new HashSet<>(
                ticketRepository.findSeatLabelsByTier(tier.getId()));

        if (requested != null && !requested.isBlank()) {

            String wanted = requested.trim().toUpperCase(Locale.ROOT);

            if (!seats.contains(wanted)) {
                throw new BusinessValidationException(
                        "Seat " + wanted + " is not in the " + tier.getTierName()
                        + " tier. Its seats are " + seats.get(0) + " to "
                        + seats.get(seats.size() - 1) + ".");
            }

            if (taken.contains(wanted)) {
                throw new BusinessValidationException(
                        "Seat " + wanted + " is already taken.");
            }

            return wanted;
        }

        return seats.stream()
                .filter(seat -> !taken.contains(seat))
                .findFirst()
                .orElseThrow(() -> new BusinessValidationException(
                        "Tickets sold out for this tier"));
    }

    @Transactional
    public TicketDTO updateTicket(Long id, TicketUpdateRequestDto updatedDto) {

        Optional<Ticket> existing = ticketRepository.findById(id);

        if (existing.isEmpty()) {
            throw new ResourceNotFoundException("Ticket not found with id: " + id);
        }

        Ticket ticket = existing.get();

        if (updatedDto.getSerialNumber() != null) {
            ticket.setSerialNumber(updatedDto.getSerialNumber());
        }

        if (updatedDto.getUserId() != null) {
            SystemUser user = systemUserRepository.findById(updatedDto.getUserId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "User not found with id: " + updatedDto.getUserId()));

            ticket.setUser(user);
            ticket.setHolder(user);
        }

        return toDto(ticketRepository.save(ticket));
    }

    @Transactional
    public void cancelTicket(Long id) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Ticket not found with id: " + id));

        TicketTier tier = ticket.getTier();

        if (tier != null && tier.getRemainingQuantity() != null) {
            ticketTierRepository.returnOneSeat(tier.getId());
        }

        SystemUser buyer = ticket.getUser();

        if (buyer != null) {
            double refund = priceOf(tier);
            if (refund > 0) {
                double balance = buyer.getWalletBalance() == null
                        ? 0.0
                        : buyer.getWalletBalance();
                buyer.setWalletBalance(round(balance + refund));
                systemUserRepository.save(buyer);
                walletTransactions.save(new WalletTransaction(
                        buyer, WalletTransaction.Kind.REFUND, refund, buyer.getWalletBalance(),
                        "Refund " + ticket.getSerialNumber()));
            }
        }

        List<GateLog> logs = gateLogRepository.findByTicket_Id(id);
        for (GateLog log : logs) {
            log.setTicket(null);
            gateLogRepository.save(log);
        }

        ticketRepository.delete(ticket);
    }

    @Transactional
    public Ticket transferTicket(Long id, Long fromUserId, String toEmail) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Ticket not found with id: " + id));

        if (ticket.getUser() == null || !ticket.getUser().getId().equals(fromUserId)) {
            throw new BusinessValidationException("Only the ticket's owner can transfer it");
        }
        if (ticket.getCheckedInAt() != null) {
            throw new BusinessValidationException("This ticket has already been used at the gate");
        }

        SystemUser target = systemUserRepository
                .findByEmail(toEmail == null ? "" : toEmail.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No account with email " + toEmail));

        if (target.getId().equals(fromUserId)) {
            throw new BusinessValidationException("That is already your ticket");
        }

        ticket.setUser(target);
        ticket.setHolder(target);
        Ticket saved = ticketRepository.save(ticket);
        gateControl.publish("transfer", saved);
        return saved;
    }

    public List<Ticket> getAllTickets() {
        return ticketRepository.findAll();
    }

    public List<Ticket> getTicketEntitiesByUser(Long userId) {
        return ticketRepository.findByUser_Id(userId);
    }

    public boolean isTicketOwner(Long ticketId, Long userId) {
        return ticketRepository.findById(ticketId)
                .map(Ticket::getUser)
                .map(owner -> owner.getId().equals(userId))
                .orElse(false);
    }

    public TicketDTO toDto(Ticket ticket) {

        TicketDTO dto = new TicketDTO(
                ticket.getId(),
                ticket.getSerialNumber(),
                ticket.getPurchaseTime(),
                ticket.getEvent() == null ? null : ticket.getEvent().getId(),
                ticket.getEvent() == null ? null : ticket.getEvent().getTitle(),

                tierNumberOf(ticket),

                ticket.getTier() == null ? null : ticket.getTier().getTierName(),
                ticket.getUser() == null ? null : ticket.getUser().getId(),
                ticket.getHolder() == null ? null : ticket.getHolder().getFullName());

        dto.setSeatLabel(ticket.getSeatLabel());

        return dto;
    }

    private Long tierNumberOf(Ticket ticket) {

        if (ticket.getTier() == null || ticket.getEvent() == null) {
            return null;
        }

        return TierNumbering.numberOf(
                TierNumbering.ordered(
                        ticketTierRepository.findByEvent_Id(ticket.getEvent().getId())),
                ticket.getTier().getId());
    }

    private void requireOnSale(Event event) {

        if (event == null) {
            return;
        }

        if (event.getStatus() != Event.EventStatus.PUBLISHED) {
            throw new BusinessValidationException(
                    "Event " + event.getId() + " is not on sale: its status is "
                            + (event.getStatus() == null
                                    ? "unset"
                                    : event.getStatus().name())
                            + ". Only PUBLISHED events can be bought.");
        }
    }

    private TicketTier resolveTier(Long eventId, Long tierNumber) {

        if (eventId == null) {
            throw new BusinessValidationException(
                    "Event is required. A tierId is the tier's number inside its "
                            + "event (1 = VIP, 2 = Standard, 3 = Economy), so the "
                            + "eventId must be sent with it.");
        }

        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found with id: " + eventId);
        }

        List<TicketTier> tiers = TierNumbering.ordered(
                ticketTierRepository.findByEvent_Id(eventId));

        return TierNumbering.byNumber(tiers, tierNumber)
                .orElseThrow(() -> new BusinessValidationException(
                        "Event " + eventId + " has no tier number " + tierNumber
                                + ". Its tiers are numbered: "
                                + TierNumbering.describe(tiers) + "."));
    }
}
