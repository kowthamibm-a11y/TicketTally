package com.example.demo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.example.demo.entity.SystemUser;
import com.example.demo.service.UserService;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('SYSTEM_ADMIN')")
@Tag(name = "5. User Management", description = "Admin-only screens for managing accounts")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "List all users", description = "Every account in the system")
    public ResponseEntity<List<SystemUser>> getAllUsers() {
        return ResponseEntity.ok(service.getAllUserEntities());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one user", description = "404 if the id does not exist")
    public ResponseEntity<SystemUser> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getUserEntityById(id));
    }

    @PostMapping
    @Operation(summary = "Create a user",
               description = """
                       Password is BCrypt-scrambled before saving and never sent back.

                       `email` must end with `@email.com`, and `username` must not \
                       already be taken. `id` and `tokenVersion` are managed by the \
                       server - anything you send for them is ignored.""")
    public ResponseEntity<SystemUser> createUser(@RequestBody SystemUser user) {
        return ResponseEntity.ok(service.createUserEntity(user));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a user", description = "Only the fields you send are changed")
    public ResponseEntity<SystemUser> updateUser(
            @PathVariable Long id,
            @RequestBody SystemUser user) {

        return ResponseEntity.ok(service.updateUserEntity(id, user));
    }

    @PostMapping("/{id}/wallet")
    @Operation(summary = "Top up a wallet",
               description = "Adds `amount` to the user's wallet balance and returns the "
                           + "updated account. Works for every role. Amount must be "
                           + "greater than zero.")
    public ResponseEntity<SystemUser> topUpWallet(
            @PathVariable Long id,
            @RequestBody Map<String, Double> body) {

        return ResponseEntity.ok(service.topUpWallet(id, body.get("amount")));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a user", description = "404 if the id does not exist")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {

        service.deleteUser(id);

        return ResponseEntity.noContent().build();
    }
}
