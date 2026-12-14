package com.droproute.backend.file;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "storage.b2")
public record B2StorageProperties(
        String keyId,
        String applicationKey,
        String bucketName,
        String endpoint,
        String region
) {
}
