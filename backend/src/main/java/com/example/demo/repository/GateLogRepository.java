package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.GateLog;

import java.util.List;

public interface GateLogRepository extends JpaRepository<GateLog, Long> {

    List<GateLog> findByTicket_Id(Long ticketId);

    List<GateLog> findAllByOrderByScanTimeDesc();

    List<GateLog> findByTicket_Event_Id(Long eventId);

}
