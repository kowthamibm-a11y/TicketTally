package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.demo.entity.Ticket;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    List<Ticket> findByUser_Id(Long userId);

    List<Ticket> findByEvent_Id(Long eventId);

    Optional<Ticket> findBySerialNumber(String serialNumber);

    long countByTier_Id(Long tierId);

    @Query("SELECT t.seatLabel FROM Ticket t "
            + "WHERE t.tier.id = :tierId AND t.seatLabel IS NOT NULL")
    List<String> findSeatLabelsByTier(@Param("tierId") Long tierId);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE Ticket t SET t.checkedInAt = :now "
            + "WHERE t.serialNumber = :serialNumber AND t.checkedInAt IS NULL")
    int markCheckedIn(@Param("serialNumber") String serialNumber,
                      @Param("now") LocalDateTime now);

}
