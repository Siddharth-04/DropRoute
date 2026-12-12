package com.droproute.backend.file;

import com.droproute.backend.auth.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FileServiceTest {

    @Mock
    private FileRepository fileRepository;

    @Mock
    private FileStorageService fileStorageService;

    @InjectMocks
    private FileService fileService;

    private User owner;
    private UUID ownerId;
    private UUID fileId;
    private File file;

    @BeforeEach
    void setUp() {
        ownerId = UUID.randomUUID();
        fileId = UUID.randomUUID();

        owner = new User();
        owner.setId(ownerId);

        file = new File();
        file.setId(fileId);
        file.setOwner(owner);
        file.setOriginalName("test.txt");
        file.setStoragePath("uploads/test.txt");
    }

    @Test
    void upload_shouldStoreFileAndSaveMetadata() throws IOException {
        MockMultipartFile uploadedFile = new MockMultipartFile(
                "file",
                "test.txt",
                "text/plain",
                "hello".getBytes()
        );

        when(fileStorageService.store(uploadedFile))
                .thenReturn("uploads/test.txt");

        when(fileRepository.save(any(File.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        File result = fileService.upload(owner, uploadedFile);

        assertEquals(owner, result.getOwner());
        assertEquals("test.txt", result.getOriginalName());
        assertEquals("uploads/test.txt", result.getStoragePath());
        assertEquals(5, result.getSize());
        assertEquals("text/plain", result.getContentType());
        assertEquals(
                "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
                result.getChecksum()
        );

        verify(fileStorageService).store(uploadedFile);
        verify(fileRepository).save(any(File.class));
    }

    @Test
    void upload_shouldPropagateIOException_whenStorageFails() throws IOException {
        MockMultipartFile uploadedFile = new MockMultipartFile(
                "file", "test.txt", "text/plain", "hello".getBytes()
        );

        when(fileStorageService.store(uploadedFile))
                .thenThrow(new IOException("Storage failed"));

        assertThrows(IOException.class,
                () -> fileService.upload(owner, uploadedFile));

        verify(fileRepository, never()).save(any(File.class));
    }

    @Test
    void getFilesByOwnerId_shouldReturnOwnerFiles() {
        List<File> files = List.of(file);

        when(fileRepository.findAllByOwnerId(ownerId))
                .thenReturn(files);

        List<File> result = fileService.getFilesByOwnerId(ownerId);

        assertEquals(1, result.size());
        assertEquals(file, result.get(0));

        verify(fileRepository).findAllByOwnerId(ownerId);
    }

    @Test
    void getFileById_shouldReturnFile_whenOwnerMatches() {
        when(fileRepository.findById(fileId))
                .thenReturn(Optional.of(file));

        File result = fileService.getFileById(fileId, owner);

        assertEquals(file, result);
    }

    @Test
    void getFileById_shouldThrow_whenOwnerDoesNotMatch() {
        User anotherUser = new User();
        anotherUser.setId(UUID.randomUUID());

        when(fileRepository.findById(fileId))
                .thenReturn(Optional.of(file));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> fileService.getFileById(fileId, anotherUser)
        );

        assertEquals("File not found", exception.getMessage());
    }

    @Test
    void getFileById_shouldThrow_whenFileDoesNotExist() {
        when(fileRepository.findById(fileId))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> fileService.getFileById(fileId, owner));
    }

    @Test
    void deleteFile_shouldDeleteStorageAndDatabaseRecord()
            throws IOException {
        when(fileRepository.findById(fileId))
                .thenReturn(Optional.of(file));

        fileService.deleteFile(fileId, owner);

        verify(fileStorageService).delete("uploads/test.txt");
        verify(fileRepository).delete(file);
    }

    @Test
    void deleteFile_shouldThrow_whenOwnerDoesNotMatch()
            throws IOException {
        User anotherUser = new User();
        anotherUser.setId(UUID.randomUUID());

        when(fileRepository.findById(fileId))
                .thenReturn(Optional.of(file));

        assertThrows(IllegalArgumentException.class,
                () -> fileService.deleteFile(fileId, anotherUser));

        verifyNoInteractions(fileStorageService);
        verify(fileRepository, never()).delete(any(File.class));
    }

    @Test
    void deleteFile_shouldThrow_whenFileDoesNotExist()
            throws IOException {
        when(fileRepository.findById(fileId))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
                () -> fileService.deleteFile(fileId, owner));

        verifyNoInteractions(fileStorageService);
        verify(fileRepository, never()).delete(any(File.class));
    }

    @Test
    void deleteFile_shouldNotDeleteDatabaseRecord_whenStorageDeletionFails()
            throws IOException {
        when(fileRepository.findById(fileId))
                .thenReturn(Optional.of(file));

        doThrow(new IOException("Deletion failed"))
                .when(fileStorageService).delete("uploads/test.txt");

        assertThrows(IOException.class,
                () -> fileService.deleteFile(fileId, owner));

        verify(fileRepository, never()).delete(any(File.class));
    }
}
