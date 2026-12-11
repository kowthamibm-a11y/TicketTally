package com.example.demo.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "wallet_transactions")
public class WalletTransaction {

    public enum Kind {
        TOPUP,
        PURCHASE,
        REFUND
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    @JsonIgnore
    private SystemUser user;

    private Kind kind;

    private Double amount;

    private Double balanceAfter;

    private String reference;

    private LocalDateTime createdAt;

    public WalletTransaction() {
    }

    public WalletTransaction(SystemUser user, Kind kind, Double amount,
                             Double balanceAfter, String reference) {
        this.user = user;
        this.kind = kind;
        this.amount = amount;
        this.balanceAfter = balanceAfter;
        this.reference = reference;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public SystemUser getUser() {
        return user;
    }

    public Kind getKind() {
        return kind;
    }

    public Double getAmount() {
        return amount;
    }

    public Double getBalanceAfter() {
        return balanceAfter;
    }

    public String getReference() {
        return reference;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
