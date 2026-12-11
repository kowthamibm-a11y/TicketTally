package com.example.demo.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import com.example.demo.entity.TicketTier;

/**
 * Seat names for a tier.
 *
 * A tier is a block of seats, so the seats are simply that block numbered from
 * one behind the tier's initial: VIP holds V1..V5, Standard S1..S20, Economy
 * E1..E50. The rule lives here alone - the booking page draws its grid from
 * the list this returns rather than rebuilding the names itself, so the two
 * sides cannot drift apart.
 */
public final class SeatLabels {

    private SeatLabels() {
    }

    public static String prefixFor(TicketTier tier) {

        String name = tier == null || tier.getTierName() == null
                ? "S"
                : tier.getTierName().trim();

        return name.isEmpty()
                ? "S"
                : name.substring(0, 1).toUpperCase(Locale.ROOT);
    }

    public static List<String> allFor(TicketTier tier) {

        List<String> seats = new ArrayList<>();

        if (tier == null || tier.getCapacity() == null) {
            return seats;
        }

        String prefix = prefixFor(tier);

        for (int seat = 1; seat <= tier.getCapacity(); seat++) {
            seats.add(prefix + seat);
        }

        return seats;
    }
}
