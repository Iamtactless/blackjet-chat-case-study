# @blackjet/s3

A type-safe, framework-agnostic S3 file management SDK for Blackjet applications. This SDK provides
a unified interface for S3 operations with automatic database tracking, file validation, and
comprehensive error handling.

## Features

- 🚀 **Framework Agnostic**: Works with any Node.js framework (Express, NestJS, Fastify, etc.)
- 📝 **Database Integration**: Automatic tracking of all S3 files in PostgreSQL
- 🔒 **Type Safety**: Full TypeScript support with Zod validation
- 🎯 **File Validation**: Built-in file size and MIME type validation
- 🔑 **Presigned URLs**: Generate time-limited access URLs for private files
- 📦 **Batch Operations**: Upload multiple files in a single operation
- 🛡️ **Error Handling**: Custom exceptions with detailed error information
- 📊 **Logging**: Integrated with @blackjet/logger for debugging
- 🧪 **Well Tested**: Comprehensive unit tests with Vitest

## Installation

```bash
pnpm add @blackjet/s3
```

## Configuration

Initialize the SDK with your configuration:

```typescript
import { S3SDK } from '@blackjet/s3';
import { createDatabaseClient } from '@blackjet/database';

// Create database client
const database = createDatabaseClient({
  main: { url: databaseUrl },
  payment: { url: paymentDatabaseUrl },
});

// Initialize S3 SDK
const s3SDK = new S3SDK({
  region: 'ap-southeast-2',
  credentials: {
    // For development with AWS SSO
    profile: 'bkjtawscli',
    // Or use explicit credentials
    accessKeyId: 'your-access-key',
    secretAccessKey: 'your-secret-key',
  },
  buckets: {
    documents: 'my-documents-bucket',
    invoices: 'my-invoices-bucket',
    uploads: 'my-general-uploads-bucket',
  },
  defaultSignedUrlExpiry: 604800, // 7 days in seconds
  database: database,

  // Optional: File validation
  maxFileSize: 100 * 1024 * 1024, // 100MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf', 'application/msword'],
});
```

## Usage

### Upload a File

```typescript
import { UploadFileOptions } from '@blackjet/s3';

// Upload a file
const result = await s3SDK.uploadFile({
  body: fileBuffer, // Buffer or string
  originalFilename: 'invoice-2024.pdf',
  contentType: 'application/pdf',
  bucketKey: 'invoices', // References 'invoices' from config.buckets
  folder: 'january', // Optional subfolder
  metadata: {
    invoiceNumber: 'INV-2024-001',
    customerId: 'CUST-123',
  },
  uploadedByUser: 'user-uuid', // Required: either uploadedByUser or uploadedByAdmin
});

console.log(result);
// {
//   id: 'file-uuid',
//   s3Key: 'invoices/user-uuid/2024-01-15/january/invoice-2024.pdf',
//   bucketName: 'my-invoices-bucket',
//   publicUrl: null, // null for private buckets
//   originalFilename: 'invoice-2024.pdf',
//   contentType: 'application/pdf',
//   sizeBytes: '1024000',
//   s3VersionId: 'version-id'
// }
```

### Generate Presigned URL

```typescript
// Get a presigned URL using the file ID from database
const signedUrl = await s3SDK.getSignedUrl({
  fileId: 'file-uuid', // ID from s3_files table
  expiresIn: 3600, // Optional: Override default expiry (1 hour)
});

console.log(signedUrl);
// https://my-invoices-bucket.s3.ap-southeast-2.amazonaws.com/invoices/...?X-Amz-Signature=...
```

### Delete a File

```typescript
// Delete file from both S3 and database
const deleted = await s3SDK.deleteFile({
  fileId: 'file-uuid',
});

console.log(deleted); // true if successful
```

### Check File Existence

```typescript
// Check if file exists in S3
const exists = await s3SDK.fileExists({
  fileId: 'file-uuid',
});

console.log(exists); // true if file exists in both DB and S3
```

### Get File Metadata

```typescript
// Get file information from database
const metadata = await s3SDK.getFileMetadata('file-uuid');

console.log(metadata);
// {
//   id: 'file-uuid',
//   originalFilename: 'invoice-2024.pdf',
//   s3Key: 'invoices/user-uuid/2024-01-15/invoice-2024.pdf',
//   bucketName: 'my-invoices-bucket',
//   contentType: 'application/pdf',
//   sizeBytes: '1024000',
//   uploadedByUser: 'user-uuid',
//   createdAt: Date,
//   ...
// }
```

### Batch Upload

```typescript
// Upload multiple files at once
const batchResult = await s3SDK.batchUpload({
  files: [
    {
      body: buffer1,
      originalFilename: 'doc1.pdf',
      contentType: 'application/pdf',
      bucketKey: 'documents',
    },
    {
      body: buffer2,
      originalFilename: 'image.jpg',
      contentType: 'image/jpeg',
      bucketKey: 'uploads',
    },
  ],
  uploadedByUser: 'user-uuid', // Applied to all files
});

console.log(batchResult);
// {
//   successful: [...], // Array of successful uploads
//   failed: [         // Array of failed uploads with errors
//     {
//       originalFilename: 'large-file.zip',
//       error: 'File size exceeds maximum allowed size'
//     }
//   ]
// }
```

## Advanced Usage

### Custom Key Generation

Use the built-in utilities to generate custom S3 keys:

```typescript
import { generateS3Key, generateUniqueFilename } from '@blackjet/s3';

// Generate a unique filename
const uniqueName = generateUniqueFilename('report.pdf');
// report_a1b2c3d4.pdf

// Generate custom S3 key
const s3Key = generateS3Key({
  bucketKey: 'documents',
  filename: 'report.pdf',
  userId: 'user123',
  folder: 'quarterly-reports',
  useTimestamp: true, // Prefix with timestamp
  useUniqueId: true, // Append unique ID
  useDatePath: true, // Organize by date
});
// documents/user123/2024-01-15/quarterly-reports/1705312800000_report_a1b2c3d4.pdf
```

### File Validation

Use the validation utilities directly:

```typescript
import { validateFile, MIME_TYPES, FILE_SIZE_LIMITS } from '@blackjet/s3';

const validation = validateFile({
  filename: 'document.pdf',
  mimeType: 'application/pdf',
  sizeInBytes: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: MIME_TYPES.documents,
  maxFileSize: FILE_SIZE_LIMITS.document,
});

if (!validation.valid) {
  console.error('Validation errors:', validation.errors);
}
```

### Error Handling

The SDK provides specific exception types for different error scenarios:

```typescript
import {
  FileNotFoundException,
  BucketNotFoundException,
  FileValidationException,
  isS3Exception,
} from '@blackjet/s3';

try {
  await s3SDK.uploadFile(options);
} catch (error) {
  if (error instanceof FileValidationException) {
    // Handle validation errors
    console.error('Validation failed:', error.details.errors);
  } else if (error instanceof BucketNotFoundException) {
    // Handle missing bucket configuration
    console.error('Bucket not configured:', error.details.bucketKey);
  } else if (isS3Exception(error)) {
    // Handle any S3 SDK exception
    console.error(`S3 Error [${error.code}]:`, error.message);
  } else {
    // Handle unexpected errors
    console.error('Unexpected error:', error);
  }
}
```

### Direct Repository Access

For advanced use cases, you can access the repository directly:

```typescript
import { S3FileRepository } from '@blackjet/s3';

const repository = new S3FileRepository(database);

// Get all files uploaded by a user
const userFiles = await repository.getS3FilesByUser('user-uuid', 50);

// Get all files uploaded by an admin
const adminFiles = await repository.getS3FilesByAdmin('admin-uuid', 100);

// Update file metadata
await repository.updateS3FileMetadata('file-uuid', {
  metadata: { processed: true },
  sizeBytes: '2048000',
});
```

## Database Schema

The SDK automatically tracks all uploaded files in the `s3_files` table:

```sql
CREATE TABLE s3_files (
  id UUID PRIMARY KEY,
  original_filename VARCHAR NOT NULL,
  s3_key VARCHAR NOT NULL,
  bucket_name VARCHAR NOT NULL,
  s3_version_id VARCHAR,
  content_type VARCHAR,
  size_bytes VARCHAR,
  public_url VARCHAR,
  metadata JSONB DEFAULT '{}',
  uploaded_by_user UUID REFERENCES users(id),
  uploaded_by_admin UUID REFERENCES admins(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  modified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Environment Configuration

For production environments without explicit credentials, the SDK will use IAM roles:

```typescript
const s3SDK = new S3SDK({
  region: process.env.AWS_REGION || 'ap-southeast-2',
  // No credentials needed - uses IAM role
  buckets: {
    documents: process.env.S3_DOCUMENTS_BUCKET,
    invoices: process.env.S3_INVOICES_BUCKET,
  },
  database: database,
  schema: schema,
});
```

## Migration Guide

If you're migrating from the existing S3 implementations in individual apps:

1. **Install the SDK**: `pnpm add @blackjet/s3`
2. **Update imports**: Replace local S3 utilities with SDK imports
3. **Initialize SDK**: Create SDK instance with your configuration
4. **Update upload code**: Use `s3SDK.uploadFile()` instead of custom implementations
5. **Update signed URL generation**: Use `s3SDK.getSignedUrl()` with file IDs
6. **Run database migrations**: Ensure `s3_files` table exists

Example migration:

```typescript
// Before (app-api/src/lib/aws-s3/s3.ts)
import { uploadFile } from './lib/aws-s3/s3';
await uploadFile(body, key, bucket, contentType);

// After
import { s3SDK } from './lib/s3-sdk';
await s3SDK.uploadFile({
  body,
  originalFilename: 'file.pdf',
  contentType,
  bucketKey: 'documents',
  uploadedByUser: userId,
});
```

## Testing

Run the test suite:

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Watch mode
pnpm test:watch
```

## Contributing

1. Follow the existing code style and patterns
2. Add tests for new features
3. Update documentation as needed
4. Ensure all tests pass before submitting PR

## License

ISC
