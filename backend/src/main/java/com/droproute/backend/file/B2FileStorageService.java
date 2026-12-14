package com.droproute.backend.file;

import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.AbstractResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Service
@Profile("prod")
public class B2FileStorageService implements FileStorageService {

    private final S3Client s3Client;
    private final B2StorageProperties properties;

    public B2FileStorageService(
            S3Client s3Client,
            B2StorageProperties properties
    ) {
        this.s3Client = s3Client;
        this.properties = properties;
    }

    @Override
    public String store(MultipartFile file) throws IOException {

        String originalFilename = file.getOriginalFilename();
        String extension = "";

        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(
                    originalFilename.lastIndexOf(".")
            );
        }

        String storageKey = "files/" + UUID.randomUUID() + extension;

        PutObjectRequest.Builder requestBuilder = PutObjectRequest.builder()
                .bucket(properties.bucketName())
                .key(storageKey);

        if (file.getContentType() != null) {
            requestBuilder.contentType(file.getContentType());
        }

        try (InputStream inputStream = file.getInputStream()) {
            s3Client.putObject(
                    requestBuilder.build(),
                    RequestBody.fromInputStream(
                            inputStream,
                            file.getSize()
                    )
            );
        }

        return storageKey;
    }

    @Override
    public void delete(String storagePath) {

        s3Client.deleteObject(
                DeleteObjectRequest.builder()
                        .bucket(properties.bucketName())
                        .key(storagePath)
                        .build()
        );
    }

    @Override
    public Resource load(String storagePath) {

        return new AbstractResource() {

            @Override
            public InputStream getInputStream() {

                return s3Client.getObject(
                        GetObjectRequest.builder()
                                .bucket(properties.bucketName())
                                .key(storagePath)
                                .build()
                );
            }

            @Override
            public String getDescription() {
                return "Backblaze B2 object: " + storagePath;
            }
        };
    }
}
