package com.example.demo.dto;

import com.example.demo.enums.UserRole;

import io.swagger.v3.oas.annotations.media.Schema;

public class RegisterRequestDto {

    @Schema(description = "The address you will sign in with. Must end with @email.com "
                        + "and must not already be registered.",
            example = "alice@email.com")
    public String email;

    @Schema(description = "The login name you want. Leave it out and your email address is "
                        + "used instead. Must not already be taken.",
            example = "alice")
    private String username;

    @Schema(description = "Your plain password. It is scrambled with BCrypt before it is stored, "
                        + "so nobody - including an administrator reading the database - "
                        + "can ever read it back.",
            example = "password123")
    private String password;

    @Schema(description = "The name shown on screen and on tickets.",
            example = "Alice Organizer")
    private String fullName;

    @Schema(description = """
            Which kind of account to create. Leave it out and you get TICKET_HOLDER.

            The four available roles are:
            * `SYSTEM_ADMIN` - full control: manages users, events, tickets and reports.
            * `EVENT_ORGANIZER` - runs events: creates them, books tickets, writes reports.
            * `GATE_CONTROLLER` - works the entrance and scans tickets as guests walk in.
            * `TICKET_HOLDER` - a normal customer who buys tickets and owns a wallet.
            """,
            example = "TICKET_HOLDER",
            defaultValue = "TICKET_HOLDER")
    private UserRole role;

    public RegisterRequestDto(){

    }

    public RegisterRequestDto(String email, String password, String fullName, UserRole role) {
        this.email = email;
        this.password = password;
        this.fullName = fullName;
        this.role = role;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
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

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

}
