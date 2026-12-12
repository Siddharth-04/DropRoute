
package com.droproute.backend.file;

import com.droproute.backend.auth.User;
import com.droproute.backend.auth.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FileControllerTest {

    @Mock
    private FileService fileService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private Authentication authentication;

    @InjectMocks
    private FileController fileController;

    private UUID userId;
    private UUID fileId;
    private User user;
    private File file;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        fileId = UUID.randomUUID();

        user = new User();
        user.setId(userId);

        file = new File();
        file.setId(fileId);
        file.setOwner(user);
        file.setOriginalName("test.txt");
        file.setSize(100L);
        file.setContentType("text/plain");
        file.setChecksum("checksum");
        file.setCreatedAt(LocalDateTime.now());

        when(authentication.getPrincipal()).thenReturn(userId);
    }

    @Test
    void upload_shouldReturnCreated() throws IOException {
        MockMultipartFile uploadedFile = new MockMultipartFile(
                "file", "test.txt", "text/plain", "hello".getBytes()
        );

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(fileService.upload(user, uploadedFile)).thenReturn(file);

        var response = fileController.upload(uploadedFile, authentication);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(fileId, response.getBody().getId());
        assertEquals("test.txt", response.getBody().getOriginalName());

        verify(fileService).upload(user, uploadedFile);
    }

    @Test
    void upload_shouldThrow_whenUserDoesNotExist() throws IOException {
        MockMultipartFile uploadedFile = new MockMultipartFile(
                "file", "test.txt", "text/plain", "hello".getBytes()
        );

        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> fileController.upload(uploadedFile, authentication));

        verifyNoInteractions(fileService);
    }

    @Test
    void getMyFiles_shouldReturnFiles() {
        when(fileService.getFilesByOwnerId(userId))
                .thenReturn(List.of(file));

        var response = fileController.getMyFiles(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());
        assertEquals(fileId, response.getBody().get(0).getId());
    }

    @Test
    void getMyFiles_shouldReturnEmptyList_whenNoFilesExist() {
        when(fileService.getFilesByOwnerId(userId))
                .thenReturn(List.of());

        var response = fileController.getMyFiles(authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isEmpty());
    }

    @Test
    void getFileById_shouldReturnFile() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(fileService.getFileById(fileId, user)).thenReturn(file);

        var response = fileController.getFileById(fileId, authentication);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(fileId, response.getBody().getId());
    }

    @Test
    void getFileById_shouldThrow_whenUserDoesNotExist() {
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> fileController.getFileById(fileId, authentication));

        verifyNoInteractions(fileService);
    }

    @Test
    void deleteFile_shouldReturnNoContent() throws IOException {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        var response = fileController.deleteFile(fileId, authentication);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        verify(fileService).deleteFile(fileId, user);
    }

    @Test
    void deleteFile_shouldThrow_whenUserDoesNotExist() throws IOException {
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> fileController.deleteFile(fileId, authentication));

        verify(fileService, never()).deleteFile(any(), any());
    }
}
