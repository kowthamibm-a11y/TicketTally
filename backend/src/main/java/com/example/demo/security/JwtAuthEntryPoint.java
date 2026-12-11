package com.example.demo.security;

import java.io.IOException;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.Optional;
import com.example.demo.entity.SystemUser;
import com.example.demo.repository.SystemUserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthEntryPoint implements AuthenticationEntryPoint {

    private final JwtUtil jwtUtil;

    private final ObjectMapper objectMapper;

    private final SystemUserRepository systemUserRepository;

    public JwtAuthEntryPoint(JwtUtil jwtUtil, ObjectMapper objectMapper,
                             SystemUserRepository systemUserRepository) {
        this.jwtUtil = jwtUtil;
        this.objectMapper = objectMapper;
        this.systemUserRepository = systemUserRepository;
    }

    @Override
    public void commence(HttpServletRequest request,
                         HttpServletResponse response,
                         AuthenticationException authException) throws IOException {

        String header = request.getHeader(HttpHeaders.AUTHORIZATION);

        String message;
        String hint;

        if (header == null || header.isBlank()) {
            message = "No credentials were sent with this request.";
            hint = "Log in at POST /api/auth/login, copy the \"token\" from the "
                 + "response, then press Authorize at the top of the Swagger page "
                 + "and paste it in.";

        } else if (!header.startsWith("Bearer ")) {
            message = "The Authorization header must start with \"Bearer \".";
            hint = "Received a header beginning \"" + firstWord(header) + "\". If you "
                 + "are using the Swagger Authorize dialog, paste the token only - "
                 + "Swagger adds the word Bearer for you.";

        } else {
            String token = header.substring(7).trim();

            if (token.startsWith("Bearer ")) {
                message = "The token itself begins with the word \"Bearer\".";
                hint = "Swagger adds \"Bearer \" automatically, so pasting it too "
                     + "sends it twice. Re-open Authorize and paste the token on "
                     + "its own.";

            } else {
                String problem = jwtUtil.explainRejection(token);

                if (problem != null) {
                    message = problem;
                    hint = "Tokens come from POST /api/auth/login and are valid for "
                         + "24 hours. Check yours with GET /api/auth/me.";
                } else {
                    String email = jwtUtil.extractEmail(token);

                    Optional<SystemUser> account =
                            (email == null || systemUserRepository == null)
                                    ? Optional.empty()
                                    : systemUserRepository.findByEmail(email)
                                            .or(() -> systemUserRepository.findByUsername(email));

                    Integer claimedVersion = jwtUtil.extractTokenVersion(token);

                    if (account.isPresent() && claimedVersion != null
                            && account.get().getTokenVersion() != claimedVersion) {
                        message = "This token has been revoked.";
                        hint = "Logging out, or changing a password, invalidates every "
                             + "token issued before it. Log in again at "
                             + "POST /api/auth/login to get a fresh one.";

                    } else if (systemUserRepository != null && email != null
                            && account.isEmpty()) {
                        message = "Token is valid, but the account it names no longer exists.";
                        hint = "The user was probably deleted after this token was "
                             + "issued. Log in again to get a token for a current account.";

                    } else {
                        message = "Token is valid, but it does not identify a usable account.";
                        hint = "Log in again at POST /api/auth/login to get a fresh token.";
                    }
                }
            }
        }

        response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");

        ApiErrorWriter.write(objectMapper, response, request,
                HttpStatus.UNAUTHORIZED, message, hint);
    }

    private static String firstWord(String header) {
        int space = header.indexOf(' ');
        String word = (space > 0) ? header.substring(0, space) : header;

        return word.length() > 12 ? word.substring(0, 12) + "..." : word;
    }
}
