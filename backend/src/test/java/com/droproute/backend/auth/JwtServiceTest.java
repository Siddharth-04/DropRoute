
package com.droproute.backend.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET =
            "DropRouteTestSecretKeyForJwtTesting2026_123456789";

    private JwtService jwtService;
    private UUID userId;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET, 60000);
        userId = UUID.randomUUID();
    }

    @Test
    void generateToken_shouldReturnValidToken() {
        String token = jwtService.generateToken(userId, "test@example.com");

        assertNotNull(token);
        assertFalse(token.isBlank());
        assertTrue(jwtService.isValid(token));
    }

    @Test
    void extractUserId_shouldReturnCorrectUserId() {
        String token = jwtService.generateToken(userId, "test@example.com");

        assertEquals(userId, jwtService.extractUserId(token));
    }

    @Test
    void isValid_shouldReturnTrueForValidToken() {
        String token = jwtService.generateToken(userId, "test@example.com");

        assertTrue(jwtService.isValid(token));
    }

    @Test
    void isValid_shouldReturnFalseForInvalidToken() {
        assertFalse(jwtService.isValid("invalid-token"));
    }

    @Test
    void isValid_shouldReturnFalseForTokenSignedWithDifferentSecret() {
        JwtService anotherJwtService =
                new JwtService(
                        "AnotherTestSecretKeyForJwtTesting2026_123456789",
                        60000
                );

        String token = anotherJwtService.generateToken(
                userId, "test@example.com"
        );

        assertFalse(jwtService.isValid(token));
    }

    @Test
    void isValid_shouldReturnFalseForExpiredToken() throws InterruptedException {
        JwtService shortLivedJwtService = new JwtService(SECRET, 1);

        String token = shortLivedJwtService.generateToken(
                userId, "test@example.com"
        );

        Thread.sleep(20);

        assertFalse(shortLivedJwtService.isValid(token));
    }
}
