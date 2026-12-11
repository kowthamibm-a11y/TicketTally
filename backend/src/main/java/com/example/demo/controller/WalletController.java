package com.example.demo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.entity.WalletTransaction;
import com.example.demo.repository.WalletTransactionRepository;
import com.example.demo.service.AuthService;

@RestController
@RequestMapping("/api/wallet")
@Tag(name = "7. Wallet", description = "The signed-in account's money")
public class WalletController {

    private final WalletTransactionRepository transactions;
    private final AuthService authService;

    public WalletController(WalletTransactionRepository transactions, AuthService authService) {
        this.transactions = transactions;
        this.authService = authService;
    }

    @GetMapping("/transactions")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "My wallet ledger", description = "Every top-up, purchase and refund, newest first")
    public ResponseEntity<List<WalletTransaction>> mine(Authentication authentication) {
        Long id = authService.getAccountByLogin(authentication.getName()).getId();
        return ResponseEntity.ok(transactions.findByUser_IdOrderByCreatedAtDesc(id));
    }
}
