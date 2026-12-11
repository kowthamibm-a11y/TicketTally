package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import com.example.demo.enums.UserRole;

public class UserDTO {

    @Schema(example = "Alice Organizer")
    private String fullName;

    @Schema(description = "Must end with @email.com.", example = "alice@email.com")
    private String email;

    @Schema(description = "The login name.", example = "alice")
    private String username;

    @Schema(accessMode = Schema.AccessMode.WRITE_ONLY,
            description = "Plain password. BCrypt-scrambled before saving and never sent back.",
            example = "alice123")
    private String password;

    @Schema(example = "TICKET_HOLDER", defaultValue = "TICKET_HOLDER")
    private UserRole role;

    public UserDTO(){

    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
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

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public String getEmail(){
        return email;
    }

    public void setEmail(String email){
        this.email = email;
    }

}
