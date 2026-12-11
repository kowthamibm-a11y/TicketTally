package com.example.demo.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.AuthRequestDto;
import com.example.demo.dto.AuthResponseDto;
import com.example.demo.dto.RegisterRequestDto;
import com.example.demo.entity.SystemUser;
import com.example.demo.enums.UserRole;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.security.JwtUtil;
import com.example.demo.validation.EmailPolicy;

import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final SystemUserRepository systemUserRepository;

    private final PasswordEncoder passwordEncoder;

    private final JwtUtil jwtUtil;

    public AuthService(SystemUserRepository systemUserRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil) {
        this.systemUserRepository = systemUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Transactional
    public AuthResponseDto login(AuthRequestDto dto) {

        SystemUser user = systemUserRepository.findByEmail(dto.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + dto.getEmail()));

        if (dto.getPassword() == null
                || !passwordEncoder.matches(dto.getPassword(), user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        return new AuthResponseDto(
                jwtUtil.generateTokenWithVersion(user.getEmail(), user.getTokenVersion()),
                user.getEmail(),
                user.getFullName(),
                user.getRole());
    }

    @Transactional
    public void logout(String login) {

        SystemUser user = getAccountByLogin(login);

        user.setTokenVersion(user.getTokenVersion() + 1);

        systemUserRepository.save(user);
    }

    @Transactional
    public void changePassword(String login,
                               String currentPassword,
                               String newPassword,
                               String confirmPassword) {

        SystemUser user = getAccountByLogin(login);

        if (currentPassword == null
                || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Current password is incorrect");
        }

        if (newPassword == null || newPassword.isBlank()) {
            throw new BusinessValidationException("New password is required");
        }

        if (!newPassword.equals(confirmPassword)) {
            throw new BusinessValidationException(
                    "New password and confirm password do not match");
        }

        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new BusinessValidationException(
                    "New password must be different from the current one");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setTokenVersion(user.getTokenVersion() + 1);

        systemUserRepository.save(user);
    }

    public SystemUser register(RegisterRequestDto dto) {

        if (dto.getEmail() == null || dto.getEmail().isBlank()) {
            throw new BusinessValidationException("Email is required");
        }

        EmailPolicy.require(dto.getEmail());
        dto.setEmail(EmailPolicy.normalize(dto.getEmail()));

        if (dto.getPassword() == null || dto.getPassword().isBlank()) {
            throw new BusinessValidationException("Password is required");
        }

        if (systemUserRepository.existsByEmail(dto.getEmail())) {
            throw new BusinessValidationException(
                    "Email already registered: " + dto.getEmail());
        }

        String username = dto.getUsername() == null || dto.getUsername().isBlank()
                ? dto.getEmail()
                : dto.getUsername().trim();

        if (systemUserRepository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Username already exists: " + username);
        }

        SystemUser user = new SystemUser();

        user.setUsername(username);
        user.setEmail(dto.getEmail());

        user.setPassword(passwordEncoder.encode(dto.getPassword()));

        user.setFullName(dto.getFullName());

        user.setRole(dto.getRole() == null ? UserRole.TICKET_HOLDER : dto.getRole());

        return systemUserRepository.save(user);
    }

    public SystemUser getAccountByLogin(String login) {

        return systemUserRepository.findByEmail(login)
                .orElseGet(() -> systemUserRepository.findByUsername(login)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "User not found: " + login)));
    }
}
