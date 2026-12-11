package com.example.demo.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class ChangePasswordRequestDto {

    @Schema(description = "The password you sign in with today.",
            example = "admin123")
    private String currentPassword;

    @Schema(description = "The password you want instead.",
            example = "newSecret456")
    private String newPassword;

    @Schema(description = "The new password typed a second time. Must match exactly.",
            example = "newSecret456")
    private String confirmPassword;

    public ChangePasswordRequestDto() {
    }

    public String getCurrentPassword() {
        return currentPassword;
    }

    public void setCurrentPassword(String currentPassword) {
        this.currentPassword = currentPassword;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }

    public String getConfirmPassword() {
        return confirmPassword;
    }

    public void setConfirmPassword(String confirmPassword) {
        this.confirmPassword = confirmPassword;
    }
}
