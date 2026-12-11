package com.example.demo.validation;

import java.util.regex.Pattern;

import com.example.demo.exception.BusinessValidationException;

public final class EmailPolicy {

    public static final String DOMAIN = "email.com";

    private static final Pattern ALLOWED =
            Pattern.compile("^[A-Za-z0-9._%+-]+@" + Pattern.quote(DOMAIN) + "$",
                            Pattern.CASE_INSENSITIVE);

    private EmailPolicy() {
    }

    public static void require(String email) {

        if (email == null || email.isBlank()) {
            throw new BusinessValidationException("Email is required");
        }

        if (!ALLOWED.matcher(email.trim()).matches()) {

            throw new BusinessValidationException(
                    "Email must end with @" + DOMAIN + " - for example alice@" + DOMAIN);
        }
    }

    public static String normalize(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }
}
