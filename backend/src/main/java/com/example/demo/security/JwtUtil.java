package com.example.demo.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;

@Component
public class JwtUtil {

    private final SecretKey signingKey;

    private final long expirationMs;

    public JwtUtil() {

        this.signingKey = Keys.secretKeyFor(SignatureAlgorithm.HS256);
        this.expirationMs = 86_400_000L;
    }

    @Autowired
    public JwtUtil(
            @Value("${jwt.secret:change-me-this-local-dev-secret-is-not-for-production-use}")
            String secret,
            @Value("${jwt.expiration-ms:86400000}")
            long expirationMs) {

        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException(
                    "jwt.secret must be at least 32 characters for HS256 signing, but it is "
                            + keyBytes.length + ". Set a longer jwt.secret in application.properties.");
        }

        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    public String generateToken(String email) {
        return generateTokenWithVersion(email, 0);
    }

    public String generateTokenWithVersion(String email, int tokenVersion) {

        if (email == null) {
            return null;
        }

        Date now = new Date();

        return Jwts.builder()
                .setSubject(email)
                .claim("tv", tokenVersion)
                .setIssuedAt(now)
                .setExpiration(new Date(now.getTime() + expirationMs))
                .signWith(signingKey, SignatureAlgorithm.HS256)
                .compact();
    }

    public Integer extractTokenVersion(String token) {
        try {
            Object claim = parseClaims(token).get("tv");

            if (claim instanceof Number number) {
                return number.intValue();
            }

            return null;

        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }

    public boolean validateToken(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public String extractEmail(String token) {
        try {
            String email = parseClaims(token).getSubject();

            return (email == null || email.isEmpty()) ? null : email;

        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }

    public String explainRejection(String token) {

        try {
            parseClaims(token);

            return null;

        } catch (ExpiredJwtException e) {
            return "Token has expired. Log in again at POST /api/auth/login "
                 + "to get a fresh one - tokens last 24 hours.";

        } catch (SignatureException e) {
            return "Token signature does not match. It was not issued by this "
                 + "server, or a character was lost while copying it.";

        } catch (MalformedJwtException e) {
            return "Token is not a well-formed JWT. Copy the value of the "
                 + "\"token\" field from the login response only - not the "
                 + "surrounding JSON, quotes or the word Bearer.";

        } catch (UnsupportedJwtException e) {
            return "Token is a JWT of a kind this server does not accept.";

        } catch (IllegalArgumentException e) {
            return "Token is empty.";

        } catch (JwtException e) {
            return "Token could not be read.";
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(signingKey)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}
