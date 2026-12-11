package com.example.demo.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.Event;

public interface EventRepository extends JpaRepository<Event, Long> {

    boolean existsByTitle(String title);

    Page<Event> findByStatus(Event.EventStatus status, Pageable pageable);

}
