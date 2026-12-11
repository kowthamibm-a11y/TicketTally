package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.SystemUser;

import java.util.Optional;

public interface SystemUserRepository extends JpaRepository<SystemUser, Long> {

    boolean existsByUsername(String username);

    Optional<SystemUser> findByUsername(String username);

    boolean existsByEmail(String email);

    Optional<SystemUser> findByEmail(String email);

}
