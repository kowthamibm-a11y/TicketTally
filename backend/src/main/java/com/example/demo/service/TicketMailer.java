package com.example.demo.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.example.demo.entity.Ticket;

@Service
public class TicketMailer {

    private static final Logger log = LoggerFactory.getLogger(TicketMailer.class);

    private final ObjectProvider<JavaMailSender> sender;

    @Value("${spring.mail.host:}")
    private String host;

    @Value("${app.mail.from:tickets@tickettally.local}")
    private String from;

    public TicketMailer(ObjectProvider<JavaMailSender> sender) {
        this.sender = sender;
    }

    @Async
    public void sendTickets(List<Ticket> tickets) {
        if (tickets == null || tickets.isEmpty() || tickets.get(0).getUser() == null) {
            return;
        }
        Ticket first = tickets.get(0);
        String to = first.getUser().getEmail();
        StringBuilder body = new StringBuilder();
        body.append("Your seat").append(tickets.size() > 1 ? "s are" : " is").append(" booked.\n\n");
        body.append("Event: ").append(first.getEvent() == null ? "" : first.getEvent().getTitle()).append("\n");
        if (first.getEvent() != null) {
            body.append("Venue: ").append(first.getEvent().getVenue()).append("\n");
            body.append("When:  ").append(first.getEvent().getStartTime()).append("\n");
        }
        body.append("Tier:  ").append(first.getTier() == null ? "" : first.getTier().getTierName()).append("\n\n");
        for (Ticket t : tickets) {
            body.append("Seat ").append(t.getSeatLabel()).append("  -  ").append(t.getSerialNumber()).append("\n");
        }
        body.append("\nShow the QR in your TicketTally wallet at the gate.\n");

        JavaMailSender mail = sender.getIfAvailable();
        if (host == null || host.isBlank() || mail == null) {
            // ponytail: no SMTP configured - log the mail instead of failing the booking
            log.info("[mail not configured] To: {}\n{}", to, body);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(from);
            msg.setTo(to);
            msg.setSubject("Your TicketTally ticket" + (tickets.size() > 1 ? "s" : ""));
            msg.setText(body.toString());
            mail.send(msg);
        } catch (Exception e) {
            log.warn("Ticket mail to {} failed: {}", to, e.getMessage());
        }
    }
}
