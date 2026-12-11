package com.example.demo.dto;

import com.example.demo.enums.UserRole;

public class RegisterResponseDto {

    private String message;

    private String username;

    private String email;

    private String fullName;

    private UserRole role;

    public RegisterResponseDto() {
    }

    public RegisterResponseDto(String message, String username, String email,
                               String fullName, UserRole role) {
        this.message = message;
        this.username = username;
        this.email = email;
        this.fullName = fullName;
        this.role = role;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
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
