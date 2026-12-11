package com.example.demo.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.dto.AuthRequestDto;
import com.example.demo.dto.AuthResponseDto;
import com.example.demo.dto.ChangePasswordRequestDto;
import com.example.demo.dto.RegisterRequestDto;
import com.example.demo.dto.RegisterResponseDto;
import com.example.demo.entity.SystemUser;
import com.example.demo.service.AuthService;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "1. Authentication", description = "Sign up for an account and log in to get a token")
@SecurityRequirements
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @Operation(summary = "Log in", description = "Returns a JWT token plus the user's name and role")
    public ResponseEntity<AuthResponseDto> login(
            @RequestBody AuthRequestDto dto) {

        return ResponseEntity.ok(authService.login(dto));
    }

    @PostMapping("/logout")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Log out",
               description = """
                       Invalidates every token already issued to this account, \
                       on every device.

                       A JWT cannot be withdrawn once handed out - the server \
                       keeps no list of what it issued. So this works by bumping \
                       a version number on the user row. Tokens already in \
                       circulation carry the old number and are refused from the \
                       next request onwards.
                       """)
    public ResponseEntity<Map<String, Object>> logout(Authentication authentication) {

        authService.logout(authentication.getName());

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "Logged out. All existing tokens for this account are now invalid.");

        return ResponseEntity.ok(body);
    }

    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Change my password",
               description = """
                       Changes the signed-in account's own password. Send the \
                       current password, the new one, and the new one again as \
                       confirmation.

                       * `401` - the current password is wrong.
                       * `400` - the two new passwords do not match, or the new \
                       password is the same as the old one.

                       Succeeding also logs the account out everywhere, so any \
                       session still running on the old password stops.
                       """)
    public ResponseEntity<Map<String, Object>> changePassword(
            Authentication authentication,
            @RequestBody ChangePasswordRequestDto dto) {

        authService.changePassword(
                authentication.getName(),
                dto.getCurrentPassword(),
                dto.getNewPassword(),
                dto.getConfirmPassword());

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "Password changed. Sign in again with the new password.");

        return ResponseEntity.ok(body);
    }

    @PostMapping("/register")
    @Operation(summary = "Register",
               description = """
                       Creates a new account with a BCrypt-scrambled password.

                       `username` is optional: send one to choose your own login \
                       name, or leave it out and your email address is used as \
                       the username. Either way it must not already be taken, \
                       otherwise you get `409`. The response echoes back the \
                       username that was actually stored.

                       **The email must end with `@email.com`.** Any other \
                       domain - `@gmail.com`, `@example.com`, anything else - \
                       is rejected with `400`. Example: `alice@email.com`.

                       The `role` field decides what the new account may do. \
                       Leave it out and you get TICKET_HOLDER. The four roles are:

                       * `SYSTEM_ADMIN` - full control: manages users, events, tickets and reports.
                       * `EVENT_ORGANIZER` - runs events: creates them, books tickets, writes reports.
                       * `GATE_CONTROLLER` - works the entrance and scans tickets as guests walk in.
                       * `TICKET_HOLDER` - a normal customer who buys tickets and owns a wallet.
                       """)
    public ResponseEntity<RegisterResponseDto> register(
            @RequestBody RegisterRequestDto dto) {

        SystemUser created = authService.register(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(new RegisterResponseDto(
                        "User registered successfully",
                        created.getUsername(),
                        created.getEmail(),
                        created.getFullName(),
                        created.getRole()));
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Check my token",
               description = """
                       Answers "is my token valid, and who am I?" - press this \
                       straight after Authorize.

                       The Authorize dialog cannot check a token: it only stores \
                       the text and attaches it to later requests, so it accepts \
                       anything you type. This endpoint is the first place the \
                       SERVER gets an opinion.

                       * `200` - the token is genuine and in date. The body names \
                       the account: `userId`, `username`, `email`, `fullName`, \
                       `role` and `walletBalance` - the spending money left in \
                       the account, which every ticket bought takes from and \
                       every ticket cancelled puts back.
                       * `401` - no token, expired, malformed, or not signed by \
                       this server. The `message` field says which.

                       `userId` is your own row id - the value the endpoints \
                       that take a user id in the URL expect. This is the \
                       simplest place to look it up.

                       A `403` on some other endpoint after a `200` here means \
                       your token is fine and your ROLE is not enough.
                       """)
    public ResponseEntity<Map<String, Object>> me(Authentication authentication) {

        SystemUser user = authService.getAccountByLogin(authentication.getName());

        Map<String, Object> body = new LinkedHashMap<>();

        body.put("authenticated", true);

        body.put("userId", user.getId());

        body.put("username", user.getUsername());

        body.put("email", user.getEmail());

        body.put("fullName", user.getFullName());

        body.put("role", user.getRole() == null ? null : user.getRole().name());

        body.put("walletBalance", user.getWalletBalance());

        body.put("roles", authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList());

        body.put("message", "Token is valid.");

        return ResponseEntity.ok(body);
    }
}
