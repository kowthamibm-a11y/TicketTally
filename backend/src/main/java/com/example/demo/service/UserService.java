package com.example.demo.service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.demo.dto.UserDTO;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.WalletTransaction;
import com.example.demo.repository.WalletTransactionRepository;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.validation.EmailPolicy;

@Service
public class UserService {

    private final SystemUserRepository repo;

    private final PasswordEncoder passwordEncoder;

    private final WalletTransactionRepository walletTransactions;

    public UserService(SystemUserRepository repo, PasswordEncoder passwordEncoder,
                       WalletTransactionRepository walletTransactions) {
        this.repo = repo;
        this.passwordEncoder = passwordEncoder;
        this.walletTransactions = walletTransactions;
    }

    public List<UserDTO> getAllUsers() {
        return repo.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public Optional<UserDTO> getUserByUsername(String username) {
        return repo.findByUsername(username).map(this::toDto);
    }

    public UserDTO createUser(UserDTO userDto) {

        EmailPolicy.require(userDto.getEmail());
        userDto.setEmail(EmailPolicy.normalize(userDto.getEmail()));

        requireEmailFree(userDto.getEmail(), null);

        if (userDto.getUsername() != null
                && repo.existsByUsername(userDto.getUsername())) {
            throw new BusinessValidationException(
                    "Username already exists: " + userDto.getUsername());
        }

        return toDto(repo.save(toEntity(userDto)));
    }

    public UserDTO updateUser(Long id, UserDTO updatedDto) {

        SystemUser user = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + id));

        applyUpdates(user, updatedDto.getUsername(), updatedDto.getEmail(),
                updatedDto.getFullName(), updatedDto.getPassword(), id);

        if (updatedDto.getRole() != null) {
            user.setRole(updatedDto.getRole());
        }

        return toDto(repo.save(user));
    }

    public List<SystemUser> getAllUserEntities() {
        return repo.findAll();
    }

    public SystemUser getUserEntityById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + id));
    }

    public SystemUser createUserEntity(SystemUser user) {

        user.setId(null);

        user.setTokenVersion(0);

        EmailPolicy.require(user.getEmail());
        user.setEmail(EmailPolicy.normalize(user.getEmail()));

        requireEmailFree(user.getEmail(), null);

        if (user.getUsername() != null && repo.existsByUsername(user.getUsername())) {
            throw new BusinessValidationException(
                    "Username already exists: " + user.getUsername());
        }

        if (user.getPassword() != null) {
            user.setPassword(passwordEncoder.encode(user.getPassword()));
        }

        return repo.save(user);
    }

    public SystemUser updateUserEntity(Long id, SystemUser updated) {

        SystemUser user = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + id));

        applyUpdates(user, updated.getUsername(), updated.getEmail(),
                updated.getFullName(), updated.getPassword(), id);

        if (updated.getRole() != null) {
            user.setRole(updated.getRole());
        }

        return repo.save(user);
    }

    public SystemUser topUpWallet(Long id, Double amount) {

        if (amount == null || amount <= 0) {
            throw new BusinessValidationException("Top-up amount must be greater than zero");
        }

        SystemUser user = getUserEntityById(id);

        double current = user.getWalletBalance() == null ? 0 : user.getWalletBalance();
        user.setWalletBalance(current + amount);

        SystemUser saved = repo.save(user);
        walletTransactions.save(new WalletTransaction(
                saved, WalletTransaction.Kind.TOPUP, amount, saved.getWalletBalance(), "Top-up"));
        return saved;
    }

    public void deleteUser(Long id) {

        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("User not found with id: " + id);
        }

        repo.deleteById(id);
    }

    private void applyUpdates(SystemUser user, String username, String email,
                              String fullName, String rawPassword, Long ownId) {

        if (username != null) {
            user.setUsername(username);
        }
        if (email != null) {
            EmailPolicy.require(email);

            String normalized = EmailPolicy.normalize(email);

            requireEmailFree(normalized, ownId);

            user.setEmail(normalized);
        }
        if (fullName != null) {
            user.setFullName(fullName);
        }

        if (rawPassword != null && !rawPassword.isBlank()) {
            user.setPassword(passwordEncoder.encode(rawPassword));
        }
    }

    private void requireEmailFree(String normalizedEmail, Long ownId) {

        repo.findByEmail(normalizedEmail).ifPresent(existing -> {

            if (ownId == null || !ownId.equals(existing.getId())) {
                throw new BusinessValidationException(
                        "Email already registered: " + normalizedEmail);
            }
        });
    }

    private UserDTO toDto(SystemUser user) {
        UserDTO dto = new UserDTO();
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setRole(user.getRole());
        return dto;
    }

    private SystemUser toEntity(UserDTO dto) {

        SystemUser user = new SystemUser();

        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        user.setFullName(dto.getFullName());
        user.setRole(dto.getRole());

        if (dto.getPassword() != null) {
            user.setPassword(passwordEncoder.encode(dto.getPassword()));
        }

        return user;
    }
}
