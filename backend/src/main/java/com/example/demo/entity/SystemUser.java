package com.example.demo.entity;

import com.example.demo.enums.UserRole;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

import io.swagger.v3.oas.annotations.media.Schema;

@Entity
@Table(name = "users")
public class SystemUser {

    public static final double STARTING_BALANCE = 500.00;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Assigned by the server. Anything you send here is ignored.")
    private Long id;

    @Column(unique = true)
    @Schema(description = "The login name. Must not already be taken.", example = "alice")
    private String username;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Schema(description = "Plain password. BCrypt-scrambled before saving and never sent back.",
            example = "alice123")
    private String password;

    @Schema(example = "Alice Organizer")
    private String fullName;

    @Schema(description = "Must end with @email.com. This is what you sign in with.",
            example = "alice@email.com")
    private String email;

    @Column(nullable = false)
    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Managed by the server for token revocation. Anything you send here is ignored.")
    private int tokenVersion = 0;

    @Enumerated(EnumType.STRING)
    @Schema(example = "TICKET_HOLDER", defaultValue = "TICKET_HOLDER")
    private UserRole role;

    @Schema(accessMode = Schema.AccessMode.READ_ONLY,
            description = "Spending money, in the same currency as ticket prices. "
                        + "Every new account opens with 500.00. A purchase debits it "
                        + "and a cancellation refunds it; the server refuses a booking "
                        + "the balance cannot cover. Anything you send here is ignored.",
            example = "500.00")
    private Double walletBalance = STARTING_BALANCE;

    public SystemUser() {
    }

    public SystemUser(Long id,
                      String username,
                      String password,
                      String fullName,
                      String email,
                      UserRole role) {

        this.id = id;
        this.username = username;
        this.password = password;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public Double getWalletBalance() {
        return walletBalance;
    }

    public void setWalletBalance(Double walletBalance) {
        this.walletBalance = walletBalance;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }

    public void setTokenVersion(int tokenVersion) {
        this.tokenVersion = tokenVersion;
    }

}
