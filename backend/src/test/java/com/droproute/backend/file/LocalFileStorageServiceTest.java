
package com.droproute.backend.file;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.lang.reflect.Field;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class LocalFileStorageServiceTest {

    @TempDir
    Path tempDirectory;

    private LocalFileStorageService storageService;

    @BeforeEach
    void setUp() throws Exception {
        storageService = new LocalFileStorageService();

        Field field = LocalFileStorageService.class
                .getDeclaredField("uploadDirectory");

        field.setAccessible(true);
        field.set(storageService, tempDirectory);
    }

    @Test
    void store_shouldCreateFileAndPreserveExtension() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file", "document.txt", "text/plain",
                "hello world".getBytes()
        );

        String storedPath = storageService.store(file);
        Path path = Path.of(storedPath);

        assertTrue(Files.exists(path));
        assertTrue(path.getFileName().toString().endsWith(".txt"));
        assertEquals("hello world", Files.readString(path));
    }

    @Test
    void store_shouldHandleFileWithoutExtension() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file", "document", "text/plain",
                "content".getBytes()
        );

        String storedPath = storageService.store(file);

        assertTrue(Files.exists(Path.of(storedPath)));
        assertFalse(Path.of(storedPath).getFileName().toString().contains("."));
    }

    @Test
    void store_shouldHandleNullFilename() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file", null, "text/plain",
                "content".getBytes()
        );

        String storedPath = storageService.store(file);

        assertTrue(Files.exists(Path.of(storedPath)));
    }

    @Test
    void delete_shouldRemoveExistingFile() throws IOException {
        Path file = Files.createFile(tempDirectory.resolve("test.txt"));

        storageService.delete(file.toString());

        assertFalse(Files.exists(file));
    }

    @Test
    void delete_shouldNotFailWhenFileDoesNotExist() {
        Path file = tempDirectory.resolve("missing.txt");

        assertDoesNotThrow(() ->
                storageService.delete(file.toString()));
    }

    @Test
    void load_shouldReturnResourceForExistingFile() throws IOException {
        Path file = Files.writeString(
                tempDirectory.resolve("test.txt"), "hello"
        );

        Resource resource = storageService.load(file.toString());

        assertTrue(resource.exists());
        assertTrue(resource.isReadable());
        assertEquals("hello", Files.readString(resource.getFile().toPath()));
    }

    @Test
    void load_shouldThrowWhenFileDoesNotExist() {
        Path file = tempDirectory.resolve("missing.txt");

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> storageService.load(file.toString())
        );

        assertEquals("File not found", exception.getMessage());
    }
}
