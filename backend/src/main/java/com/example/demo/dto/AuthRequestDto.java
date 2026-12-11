package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class AuthRequestDto {

    @Schema(example = "string@email.com")
    private String email;

    @Schema(example = "string123")
    private String password;

    public AuthRequestDto(String email, String password) {
        this.email = email;
        this.password = password;
    }

    public AuthRequestDto(){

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

}
