package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.demo.entity.TicketTier;

import java.util.List;

public interface TicketTierRepository extends JpaRepository<TicketTier, Long> {

    List<TicketTier> findByEvent_Id(Long eventId);

    @Query("select t.event.id, sum(t.capacity), sum(t.remainingQuantity) "
         + "from TicketTier t where t.event.id in :eventIds group by t.event.id")
    List<Object[]> sumSeatsByEventIds(@Param("eventIds") List<Long> eventIds);

    @Modifying(flushAutomatically = true)
    @Query("update TicketTier t set t.remainingQuantity = t.remainingQuantity - 1 "
         + "where t.id = :id and t.remainingQuantity > 0")
    int takeOneSeat(@Param("id") Long id);

    @Modifying(flushAutomatically = true)
    @Query("update TicketTier t set t.remainingQuantity = t.remainingQuantity + 1 "
         + "where t.id = :id")
    int returnOneSeat(@Param("id") Long id);

}
