package com.example.demo.security;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    public RestAccessDeniedHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void handle(HttpServletRequest request,
                       HttpServletResponse response,
                       AccessDeniedException ex) throws IOException {

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        String roles = (auth == null) ? "none" : auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .reduce((a, b) -> a + ", " + b)
                .orElse("none");

        String who = (auth == null) ? "This request" : "Signed in as " + auth.getName();

        ApiErrorWriter.write(objectMapper, response, request,
                HttpStatus.FORBIDDEN,
                who + " with role " + roles + " - not permitted on this endpoint.",
                "Your token is valid; the account simply lacks the role this "
              + "endpoint requires. The required role is listed on the endpoint's "
              + "description in Swagger. An account's role is set at registration "
              + "and can be changed by a SYSTEM_ADMIN.");
    }
}
