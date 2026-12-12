package com.droproute.backend.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    @Mock
    private Authentication authentication;

    @InjectMocks
    private AuthController authController;

    private UUID userId;
    private User user;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();

        user = new User();
        user.setId(userId);
        user.setFullName("Test User");
        user.setEmail("test@example.com");
    }

    @Test
    void register_shouldReturnCreated() {
        RegisterRequest request = new RegisterRequest();
        request.setFullName("Test User");
        request.setEmail("test@example.com");
        request.setPassword("password123");

        when(authService.register(
                "Test User", "test@example.com", "password123"
        )).thenReturn(user);

        ResponseEntity<Void> response =
                authController.register(request);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());

        verify(authService).register(
                "Test User", "test@example.com", "password123"
        );
    }

    @Test
    void login_shouldReturnJwtToken() {
        LoginRequest request = new LoginRequest();
        request.setEmail("test@example.com");
        request.setPassword("password123");

        when(authService.login("test@example.com", "password123"))
                .thenReturn("test-jwt-token");

        ResponseEntity<LoginResponse> response =
                authController.login(request);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("test-jwt-token",
                response.getBody().getAccessToken());
        assertEquals("Bearer",
                response.getBody().getTokenType());
    }

    @Test
    void me_shouldReturnCurrentUserDetails() {
        when(authentication.getPrincipal()).thenReturn(userId);
        when(authService.getCurrentUser(userId)).thenReturn(user);

        ResponseEntity<MeResponse> response =
                authController.me(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(userId.toString(), response.getBody().getId());
        assertEquals("Test User", response.getBody().getFullName());
        assertEquals("test@example.com", response.getBody().getEmail());

        verify(authService).getCurrentUser(userId);
    }
}
