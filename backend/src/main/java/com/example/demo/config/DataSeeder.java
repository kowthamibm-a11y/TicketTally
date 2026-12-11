package com.example.demo.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.List;
import java.util.Set;

import com.example.demo.entity.Event;
import com.example.demo.entity.Report;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.TicketTier;
import com.example.demo.enums.UserRole;
import com.example.demo.repository.EventRepository;
import com.example.demo.repository.ReportRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.TicketTierRepository;
import com.example.demo.service.EventService;

@Component
public class DataSeeder implements CommandLineRunner {

    /** The password every seeded account is given. Development only. */
    private static final String SEED_PASSWORD = "Pass@123";

    private final SystemUserRepository systemUserRepository;

    private final PasswordEncoder passwordEncoder;

    private final EventRepository eventRepository;

    private final TicketTierRepository ticketTierRepository;

    private final ReportRepository reportRepository;

    private final EventService eventService;

    public DataSeeder(SystemUserRepository systemUserRepository,
                      PasswordEncoder passwordEncoder,
                      EventRepository eventRepository,
                      TicketTierRepository ticketTierRepository,
                      ReportRepository reportRepository,
                      EventService eventService) {
        this.systemUserRepository = systemUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.eventRepository = eventRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.reportRepository = reportRepository;
        this.eventService = eventService;
    }

    @Override
    public void run(String... args) {

        seedAccounts();

        openWalletsForOlderAccounts();

        seedEvents();

        backfillEventDetails();

        seedDefaultTiersForEventsWithNone();

        soldOutSeededEvents();

        seedDummyReports();
    }

    /**
     * One sign-in per role, so every part of the app can be reached without
     * creating an account by hand.
     *
     * These are re-applied on every start: the password below is the one that
     * works, even if the row already exists from an earlier run with different
     * credentials. That is what makes changing a password here take effect.
     *
     * These are development logins. A real deployment must not ship them -
     * seed from environment variables, or delete this seeder entirely.
     */
    private void seedAccounts() {

        seedAccount("admin", "admin@email.com",
                "System Administrator", UserRole.SYSTEM_ADMIN);

        seedAccount("organizer", "organizer@email.com",
                "Event Organizer", UserRole.EVENT_ORGANIZER);

        seedAccount("gate", "gate@email.com",
                "Gate Controller", UserRole.GATE_CONTROLLER);

        seedAccount("holder", "holder@email.com",
                "Ticket Holder", UserRole.TICKET_HOLDER);
    }

    /**
     * Accounts that existed before wallets did come back with an empty column
     * rather than the opening balance, so they are topped up once here. An
     * account that has already spent some of its money is left alone.
     */
    private void openWalletsForOlderAccounts() {

        for (SystemUser user : systemUserRepository.findAll()) {
            if (user.getWalletBalance() == null) {
                user.setWalletBalance(SystemUser.STARTING_BALANCE);
                systemUserRepository.save(user);
            }
        }
    }

    private void seedAccount(String username, String email,
                             String fullName, UserRole role) {

        SystemUser user = systemUserRepository.findByUsername(username)
                .or(() -> systemUserRepository.findByEmail(email))
                .orElseGet(SystemUser::new);

        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(fullName);
        user.setRole(role);
        user.setPassword(passwordEncoder.encode(SEED_PASSWORD));

        if (user.getWalletBalance() == null) {
            user.setWalletBalance(SystemUser.STARTING_BALANCE);
        }

        systemUserRepository.save(user);
    }

    /**
     * A catalogue wide enough to fill every journal on the events page: one
     * running now, several this week, a longer horizon, two still in draft,
     * one cancelled, and two that have already closed.
     *
     * The times are relative to startup, so the page never ages into a list of
     * events that all finished last year. Titles are the key - an event
     * already in the database is left exactly as it is.
     */
    private void seedEvents() {

        Map<String, Event> existing = new HashMap<>();
        for (Event event : eventRepository.findAll()) {
            existing.putIfAbsent(event.getTitle(), event);
        }

        Object[][] catalogue = {
            {"Neon Skyline Live", "Grand Arena", -2L, Event.EventStatus.PUBLISHED,
             "Music", "English", "UA", 180,
             "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3",
             "Synths, strings and a wall of light over the arena floor. Doors an hour before the first set; the headline act closes just before midnight."},
            {"Midnight Jazz Sessions", "The Blue Room", 7L, Event.EventStatus.PUBLISHED,
             "Music", "English", "A", 120,
             "https://images.unsplash.com/photo-1511192336575-5a79af67a629",
             "A late quartet in a small room, played close and unamplified. Table service stops when the second set begins."},
            {"Harbour Lights Food Fair", "Dockside Yard", 48L, Event.EventStatus.PUBLISHED,
             "Food", "Multilingual", "U", 480,
             "https://images.unsplash.com/photo-1555939594-58d7cb561ad1",
             "Forty kitchens along the water, from street griddles to a single-table tasting counter. Entry covers the grounds; food is paid stall by stall."},
            {"Paper Lanterns: Premiere Night", "Cine Palace", 72L, Event.EventStatus.PUBLISHED,
             "Film", "Tamil", "UA", 142,
             "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba",
             "The first public screening, with the director and lead cast in the room for a half-hour conversation afterwards."},
            {"Sunrise Half Marathon", "Riverside Loop", 120L, Event.EventStatus.PUBLISHED,
             "Sports", "English", "U", 240,
             "https://images.unsplash.com/photo-1552674605-db6ffd4facb5",
             "Twenty-one kilometres along the river, flagged off at first light. Bibs and chips collect from the yard the evening before."},
            {"Rooftop Cinema Double Bill", "Sky Terrace", 216L, Event.EventStatus.DRAFT,
             "Film", "English", "UA", 260,
             "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c",
             "Two features under the open sky with an interval long enough to eat. Blankets provided; the programme is still being confirmed."},
            {"Global Tech Summit", "Convention Centre", 288L, Event.EventStatus.PUBLISHED,
             "Conference", "English", "U", 540,
             "https://images.unsplash.com/photo-1540575467063-178a50c2df87",
             "One day, three tracks, and a corridor built for the conversations between them. Keynote at nine, closing panel at six."},
            {"Desert Rally Meetup", "North Flats", 384L, Event.EventStatus.CANCELLED,
             "Sports", "English", "UA", 600,
             "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf",
             "Cancelled by the organisers after the route permit was withdrawn. Ticket holders have been refunded in full."},
            {"The Winter Ballet: Coppelia", "Royal Opera House", 504L, Event.EventStatus.PUBLISHED,
             "Theatre", "No dialogue", "U", 165,
             "https://images.unsplash.com/photo-1518834107812-67b0b7c58434",
             "Delibes' comic ballet in three acts, staged with the full orchestra in the pit. Two intervals of twenty minutes."},
            {"Symphony No. 9 Season Opener", "Concert Hall", 816L, Event.EventStatus.PUBLISHED,
             "Music", "No dialogue", "U", 135,
             "https://images.unsplash.com/photo-1465847899084-d164df4dedc6",
             "The season opens on the Ninth, with the chorus placed behind the orchestra rather than beside it. Latecomers are seated at the first pause."},
            {"Clay Court Open Finals", "Centre Court", 1440L, Event.EventStatus.PUBLISHED,
             "Sports", "English", "U", 300,
             "https://images.unsplash.com/photo-1554068865-24cecd4e34b8",
             "Both finals on one afternoon, doubles first. Play continues through light rain; the roof closes only for a stoppage."},
            {"Monsoon Poetry Slam", "The Old Theatre", 1152L, Event.EventStatus.PUBLISHED,
             "Literature", "Multilingual", "UA", 150,
             "https://images.unsplash.com/photo-1478720568477-152d9b164e26",
             "Sixteen poets, three rounds, judged from the floor. Sign-up for the open slots closes an hour before the first bell."},
            {"New Year Countdown Gala", "Grand Arena", 2760L, Event.EventStatus.DRAFT,
             "Music", "English", "A", 300,
             "https://images.unsplash.com/photo-1467810563316-b5476525c0f9",
             "A long night with four stages and a countdown at midnight. Line-up and stage times are not final yet."},
            {"Retro Arcade Weekender", "Warehouse 9", -216L, Event.EventStatus.PUBLISHED,
             "Gaming", "English", "U", 600,
             "https://images.unsplash.com/photo-1511512578047-dfb367046420",
             "Two hundred cabinets on free play, a repair bench in the corner, and a tournament ladder running all weekend."},
            {"Lantern Festival Night Market", "Old Town Square", -528L, Event.EventStatus.PUBLISHED,
             "Festival", "Multilingual", "U", 300,
             "https://images.unsplash.com/photo-1508973379184-7517410fb0bc",
             "The square lit end to end, with makers' stalls under the arcades and the lantern release at ten."},

            /* Below this line the events exist so that every choice in the
               status filter has at least two of them to show. The dates decide
               Upcoming, Ongoing and Ended; the status column decides Draft and
               Cancelled; Sold out is settled afterwards by emptying the tiers,
               in soldOutSeededEvents(). */
            {"Street Food Carnival", "Riverside Market", -1L, Event.EventStatus.PUBLISHED,
             "Food", "Multilingual", "U", 360,
             "https://images.unsplash.com/photo-1533777857889-4be7c70b33f7",
             "Griddles and grills the length of the promenade, running from lunch into the evening. Entry is free; each stall takes its own payment."},
            {"Open Air Opera: Carmen", "Castle Gardens", 660L, Event.EventStatus.CANCELLED,
             "Theatre", "French", "U", 195,
             "https://images.unsplash.com/photo-1507924538820-ede94a04019d",
             "Cancelled after the stage build failed its wind assessment. Every ticket has been refunded to the wallet it was bought with."},
            {"Indie Film Marathon", "Cine Palace", 96L, Event.EventStatus.PUBLISHED,
             "Film", "Multilingual", "UA", 420,
             "https://images.unsplash.com/photo-1440404653325-ab127d49abc1",
             "Six features back to back with twenty minutes between each. Every seat went in the first week."},
            {"Stand-Up Marathon", "The Old Theatre", 168L, Event.EventStatus.PUBLISHED,
             "Comedy", "English", "A", 240,
             "https://images.unsplash.com/photo-1527224538127-2104bb71c51b",
             "Twelve comedians, ten minutes each, no interval. The room is small and it filled the day it opened."}
        };

        LocalDateTime now = LocalDateTime.now();

        for (Object[] row : catalogue) {

            String title = (String) row[0];

            Event event = existing.get(title);

            /* Only the title is matched. An event this seeder created on an
               earlier build - before the picture and listing details existed -
               is filled in rather than skipped, which is why a new detail here
               reaches the events that are already in the database. When it was
               never there at all, it is created outright. */
            if (event == null) {

                event = new Event();

                event.setTitle(title);
                event.setVenue((String) row[1]);
                event.setStartTime(now.plusHours((Long) row[2]));
                event.setStatus((Event.EventStatus) row[3]);
            }

            if (isBlank(event.getCategory())) {
                event.setCategory((String) row[4]);
            }
            if (isBlank(event.getLanguage())) {
                event.setLanguage((String) row[5]);
            }
            if (isBlank(event.getAgeRating())) {
                event.setAgeRating((String) row[6]);
            }
            if (event.getDurationMinutes() == null) {
                event.setDurationMinutes((Integer) row[7]);
            }
            if (isBlank(event.getImageUrl())) {
                event.setImageUrl((String) row[8]);
            }
            if (isBlank(event.getDescription())) {
                event.setDescription((String) row[9]);
            }

            eventRepository.save(event);
        }
    }


    /**
     * The events that were already here when the picture, blurb and listing
     * details were added. Only empty fields are filled - anything an organiser
     * has typed is left exactly as it is, so this stays safe to run on every
     * start.
     */
    private void backfillEventDetails() {

        Object[][] details = {
            {"Summer Music Festival", "Music", "English", "U", 600,
             "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3",
             "Three stages across the park from noon until the last set. In-and-out is allowed on the same wristband."},
            {"Tech Conference 2026", "Conference", "English", "U", 480,
             "https://images.unsplash.com/photo-1505373877841-8d25f7d46678",
             "A full day of talks and workshops, with the workshop rooms capped so every seat has a bench."},
            {"Comedy Night Live", "Comedy", "English", "A", 120,
             "https://images.unsplash.com/photo-1585699324551-f6c309eedeca",
             "Four sets and a compere, running without an interval. Front rows are fair game."},
            {"Championship Final", "Sports", "English", "U", 210,
             "https://images.unsplash.com/photo-1461896836934-ffe607ba8211",
             "The final, with the stands open two hours early for the warm-up."}
        };

        for (Object[] row : details) {

            eventRepository.findAll().stream()
                    .filter(event -> row[0].equals(event.getTitle()))
                    .forEach(event -> {

                        if (isBlank(event.getCategory())) {
                            event.setCategory((String) row[1]);
                        }
                        if (isBlank(event.getLanguage())) {
                            event.setLanguage((String) row[2]);
                        }
                        if (isBlank(event.getAgeRating())) {
                            event.setAgeRating((String) row[3]);
                        }
                        if (event.getDurationMinutes() == null) {
                            event.setDurationMinutes((Integer) row[4]);
                        }
                        if (isBlank(event.getImageUrl())) {
                            event.setImageUrl((String) row[5]);
                        }
                        if (isBlank(event.getDescription())) {
                            event.setDescription((String) row[6]);
                        }

                        eventRepository.save(event);
                    });
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private void seedDefaultTiersForEventsWithNone() {

        for (Event event : eventRepository.findAll()) {

            if (ticketTierRepository.findByEvent_Id(event.getId()).isEmpty()) {

                ticketTierRepository.saveAll(eventService.buildDefaultTiers(event));
            }
        }
    }

    /**
     * "Sold out" is not a status an organiser sets - the events page works it
     * out from the seats left across an event's tiers. So the two events that
     * exist to fill that filter are emptied here, once their tiers have been
     * created.
     *
     * Only tiers that are still untouched are zeroed: an event somebody has
     * really been selling is left as it is, and a seat returned by a
     * cancellation is not quietly taken away again on the next restart.
     */
    private void soldOutSeededEvents() {

        Set<String> titles = Set.of("Indie Film Marathon", "Stand-Up Marathon");

        for (Event event : eventRepository.findAll()) {

            if (!titles.contains(event.getTitle())) {
                continue;
            }

            for (TicketTier tier : ticketTierRepository.findByEvent_Id(event.getId())) {

                Integer remaining = tier.getRemainingQuantity();
                Integer capacity = tier.getCapacity();

                if (remaining != null && capacity != null
                        && remaining.equals(capacity)) {

                    tier.setRemainingQuantity(0);
                    ticketTierRepository.save(tier);
                }
            }
        }
    }

    private void seedDummyReports() {

        Set<String> existingNames = new HashSet<>();
        for (Report existing : reportRepository.findAll()) {
            existingNames.add(existing.getName());
        }

        List<Event> events = eventRepository.findAll();

        String[][] samples = {
            {"July Ticket Sales",        "ANALYTICS",
             "1,248 tickets sold across all tiers. Revenue closed 12% above target at "
             + "GBP 74,880. VIP sold out 9 days before the doors opened."},

            {"Gate Entry Summary",       "SECURITY",
             "3,102 scans processed. 47 entries refused: 31 duplicate tickets, "
             + "11 tickets for the wrong date, 5 cancelled after purchase."},

            {"Weekend Attendance",       "ANALYTICS",
             "Saturday drew 68% of the weekend footfall. Average arrival time was "
             + "18:42, a full hour after the gates opened."},

            {"Refund Activity",          "ANALYTICS",
             "62 refunds issued, 4.9% of sales. Nearly half cite a date clash, which "
             + "matches the pattern seen in the previous two events."},

            {"Incident Log",             "SECURITY",
             "Two gate controllers reported crowding at the north entrance between "
             + "19:00 and 19:30. No injuries. Recommend a third scanner next time."},

            {"Tier Performance",         "ANALYTICS",
             "STANDARD tier accounted for 71% of units but only 44% of revenue. "
             + "PREMIUM sold slowest and finished at 58% capacity."}
        };

        LocalDateTime now = LocalDateTime.now();

        for (int i = 0; i < samples.length; i++) {

            if (existingNames.contains(samples[i][0])) {
                continue;
            }

            Report report = new Report();

            report.setName(samples[i][0]);
            report.setType(samples[i][1]);
            report.setReportType(samples[i][1]);
            report.setContent(samples[i][2]);
            report.setGeneratedAt(now.minusDays(i + 1L));

            if (!events.isEmpty()) {
                report.setEvent(events.get(i % events.size()));
            }

            reportRepository.save(report);
        }
    }
}
