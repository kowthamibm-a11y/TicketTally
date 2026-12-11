package com.example.demo.exception;

import java.util.HashMap;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.mapping.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleResourceNotFound(
            ResourceNotFoundException ex) {

        Map<String, String> body = new HashMap<>();

        body.put("message", ex.getMessage());

        return new ResponseEntity<>(body, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(TooManyRequestsException.class)
    public ResponseEntity<Map<String, String>> handleTooMany(TooManyRequestsException ex) {
        Map<String, String> body = new HashMap<>();
        body.put("message", ex.getMessage());
        return new ResponseEntity<>(body, HttpStatus.TOO_MANY_REQUESTS);
    }

    @ExceptionHandler(BusinessValidationException.class)
    public ResponseEntity<Map<String, String>> handleBusinessValidation(
            BusinessValidationException ex) {

        Map<String, String> body = new HashMap<>();
        body.put("message", ex.getMessage());

        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(PropertyReferenceException.class)
    public ResponseEntity<Map<String, String>> handleBadSortProperty(
            PropertyReferenceException ex) {

        Map<String, String> body = new HashMap<>();

        body.put("message",
                "Unknown sort property '" + ex.getPropertyName()
                        + "'. Use a real field name such as id, title, venue, "
                        + "startTime or status - for example sort=startTime,desc.");

        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrityViolation(
            DataIntegrityViolationException ex) {

        Map<String, String> body = new HashMap<>();

        String cause = String.valueOf(ex.getMostSpecificCause().getMessage()).toLowerCase();

        if (cause.contains("foreign key")) {

            body.put("message",
                    "This refers to a row that does not exist, or is still "
                            + "referred to by other rows. Check any id you sent - "
                            + "such as an eventId, tierId or userId - names something "
                            + "real, and that nothing else still points at a row you "
                            + "are trying to delete.");

            return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
        }

        body.put("message",
                "That value conflicts with data that already exists. A field "
                        + "which must be unique - such as a ticket's serial number, "
                        + "an email or a username - was given a value another row "
                        + "already holds.");

        return new ResponseEntity<>(body, HttpStatus.CONFLICT);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(
            IllegalArgumentException ex) {

        Map<String, String> body = new HashMap<>();

        body.put("message", ex.getMessage() == null
                ? "A value in the request could not be accepted."
                : ex.getMessage());

        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(jakarta.validation.ConstraintViolationException.class)
    public ResponseEntity<Map<String, String>> handleConstraintViolation(
            jakarta.validation.ConstraintViolationException ex) {

        Map<String, String> body = new HashMap<>();

        String detail = ex.getConstraintViolations().stream()
                .map(violation -> violation.getPropertyPath() + ": " + violation.getMessage())
                .reduce((a, b) -> a + "; " + b)
                .orElse("a field held a value that is not allowed");

        body.put("message", "The request was rejected: " + detail + ".");

        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }
}
