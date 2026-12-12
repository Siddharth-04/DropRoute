
package com.droproute.backend.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    private UUID userId;
    private User user;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();

        user = new User();
        user.setId(userId);
        user.setFullName("Test User");
        user.setEmail("test@example.com");
        user.setPasswordHash("encoded-password");
    }

    @Test
    void register_shouldSaveUserWithEncodedPassword() {
        when(userRepository.existsByEmail("test@example.com"))
                .thenReturn(false);
        when(passwordEncoder.encode("password123"))
                .thenReturn("encoded-password");
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        User result = authService.register(
                "Test User", "test@example.com", "password123"
        );

        assertEquals("Test User", result.getFullName());
        assertEquals("test@example.com", result.getEmail());
        assertEquals("encoded-password", result.getPasswordHash());

        verify(userRepository).existsByEmail("test@example.com");
        verify(passwordEncoder).encode("password123");
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_shouldThrowWhenEmailAlreadyExists() {
        when(userRepository.existsByEmail("test@example.com"))
                .thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> authService.register(
                        "Test User", "test@example.com", "password123"
                ));

        verify(userRepository, never()).save(any());
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void login_shouldReturnJwtTokenForValidCredentials() {
        when(userRepository.findByEmail("test@example.com"))
                .thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "encoded-password"))
                .thenReturn(true);
        when(jwtService.generateToken(userId, "test@example.com"))
                .thenReturn("test-jwt-token");

        String token = authService.login(
                "test@example.com", "password123"
        );

        assertEquals("test-jwt-token", token);

        verify(jwtService).generateToken(userId, "test@example.com");
    }

    @Test
    void login_shouldThrowWhenEmailDoesNotExist() {
        when(userRepository.findByEmail("unknown@example.com"))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> authService.login(
                        "unknown@example.com", "password123"
                ));

        verifyNoInteractions(passwordEncoder, jwtService);
    }

    @Test
    void login_shouldThrowWhenPasswordIsIncorrect() {
        when(userRepository.findByEmail("test@example.com"))
                .thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "encoded-password"))
                .thenReturn(false);

        assertThrows(IllegalArgumentException.class,
                () -> authService.login(
                        "test@example.com", "wrong-password"
                ));

        verify(passwordEncoder).matches(
                "wrong-password", "encoded-password"
        );
        verifyNoInteractions(jwtService);
    }

    @Test
    void getCurrentUser_shouldReturnUser() {
        when(userRepository.findById(userId))
                .thenReturn(Optional.of(user));

        User result = authService.getCurrentUser(userId);

        assertSame(user, result);
    }

    @Test
    void getCurrentUser_shouldThrowWhenUserDoesNotExist() {
        when(userRepository.findById(userId))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> authService.getCurrentUser(userId));
    }
}
