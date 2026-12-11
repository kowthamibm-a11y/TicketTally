package com.example.demo.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import com.example.demo.entity.TicketTier;

final class TierNumbering {

    private TierNumbering() {
    }

    static List<TicketTier> ordered(List<TicketTier> tiers) {

        List<TicketTier> copy = new ArrayList<>(tiers);

        copy.sort(Comparator.comparing(TicketTier::getId,
                Comparator.nullsLast(Comparator.naturalOrder())));

        return copy;
    }

    static Optional<TicketTier> byNumber(List<TicketTier> orderedTiers, Long number) {

        if (number == null || number < 1 || number > orderedTiers.size()) {
            return Optional.empty();
        }

        return Optional.of(orderedTiers.get((int) (number - 1)));
    }

    static Long numberOf(List<TicketTier> orderedTiers, Long tierRowId) {

        if (tierRowId == null) {
            return null;
        }

        for (int i = 0; i < orderedTiers.size(); i++) {
            if (tierRowId.equals(orderedTiers.get(i).getId())) {
                return (long) (i + 1);
            }
        }

        return null;
    }

    static String describe(List<TicketTier> orderedTiers) {

        if (orderedTiers.isEmpty()) {
            return "this event has no tiers";
        }

        StringBuilder sb = new StringBuilder();

        for (int i = 0; i < orderedTiers.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            sb.append(i + 1).append(" = ").append(orderedTiers.get(i).getTierName());
        }

        return sb.toString();
    }
}
