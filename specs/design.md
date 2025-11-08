# Technical Design Document

## Architecture Overview

The AWS Product Image OCR Processing System is a serverless architecture that automatically processes uploaded product images to extract specifications using AI. The system consists of a React frontend, AWS Lambda functions, S3 storage, DynamoDB database, and Amazon Bedrock with Claude model for OCR processing.

## System Components

### Frontend Layer
- **React Application**: Single-page application hosted locally
- **File Upload Interface**: Drag-and-drop and button-based image upload
- **Real-time Status Updates**: WebSocket or polling for processing status
- **Results Display**: Formatted view of extracted product specifications

### API Layer
- **Upload API**: REST endpoint for image upload to S3
- **Status API**: Endpoint to check processing status
- **Results API**: Endpoint to retrieve extracted product data
- **CORS Configuration**: Proper headers for frontend-backend communication

### Processing Layer
- **S3 Event Trigger**: Automatically triggers Lambda when image is uploaded
- **OCR Lambda Function**: Processes images using Bedrock Claude model
- **Data Extraction**: Extracts product specifications from image analysis
- **Error Handling**: Manages processing failures and retries

### Storage Layer
- **S3 Bucket**: Stores uploaded product images
- **DynamoDB Table**: Stores extracted product specifications as JSON
- **Processing Status**: Tracks OCR processing state

### AI/ML Layer
- **Amazon Bedrock**: Managed AI service for Claude model access
- **Claude Model**: Analyzes images and extracts product information
- **Prompt Engineering**: Structured prompts for consistent data extraction

## Data Flow Sequence

```
1. User uploads image via React frontend
2. Frontend calls Upload API
3. API uploads image to S3 bucket
4. S3 triggers OCR Lambda function
5. Lambda retrieves image from S3
6. Lambda calls Bedrock with Claude model
7. Claude analyzes image and extracts product data
8. Lambda saves extracted data to DynamoDB
9. Frontend polls Status API for completion
10. Frontend retrieves and displays results via Results API
```

## Database Schema

### DynamoDB Table: ProductSpecifications
```json
{
  "id": "string (partition key)",
  "imageUrl": "string",
  "uploadTimestamp": "string (ISO 8601)",
  "processingStatus": "string (pending|processing|completed|failed)",
  "extractedData": {
    "productName": "string",
    "brand": "string", 
    "category": "string",
    "price": "string",
    "dimensions": "string",
    "weight": "string",
    "description": "string",
    "additionalDetails": "object"
  },
  "errorMessage": "string (optional)",
  "processedTimestamp": "string (ISO 8601, optional)"
}
```

## API Specifications

### POST /upload
- **Purpose**: Upload product image
- **Request**: Multipart form data with image file
- **Response**: `{id: string, uploadUrl: string, status: string}`

### GET /status/{id}
- **Purpose**: Check processing status
- **Response**: `{id: string, status: string, progress: number}`

### GET /results/{id}
- **Purpose**: Retrieve extracted product data
- **Response**: `{id: string, extractedData: object, timestamp: string}`

## Infrastructure Components

### AWS Services
- **S3**: Image storage with event notifications
- **Lambda**: Serverless compute for OCR processing
- **DynamoDB**: NoSQL database for extracted data
- **Bedrock**: Managed AI service for Claude model
- **API Gateway**: REST API endpoints
- **IAM**: Security and permissions management

### CDK Stack Components
- S3 bucket with Lambda trigger configuration
- Lambda function with Bedrock permissions
- DynamoDB table with appropriate indexes
- API Gateway with CORS enabled
- IAM roles and policies for service interactions

## Security Considerations

### IAM Permissions
- Lambda execution role with S3 read, DynamoDB write, Bedrock invoke permissions
- API Gateway with appropriate resource policies
- S3 bucket with restricted public access
- Principle of least privilege for all service interactions

### Data Protection
- Image files stored securely in S3
- Extracted data encrypted at rest in DynamoDB
- API endpoints with proper error handling to prevent information leakage

## Performance Considerations

### Scalability
- Lambda functions auto-scale based on demand
- DynamoDB on-demand pricing for variable workloads
- S3 handles unlimited image storage

### Optimization
- Efficient image processing with appropriate timeout settings
- Batch processing capabilities for multiple images
- Caching strategies for frequently accessed data

## Error Handling

### Processing Failures
- Retry logic for transient Bedrock API failures
- Dead letter queue for failed processing attempts
- Comprehensive error logging and monitoring

### User Experience
- Clear error messages for upload failures
- Processing status indicators
- Graceful degradation for service unavailability

## Testing Strategy

### Unit Testing
- Lambda function logic testing
- API endpoint validation
- Data extraction accuracy testing

### Integration Testing
- End-to-end workflow with sample images
- S3 to Lambda trigger validation
- DynamoDB data persistence verification

### UI Testing
- Drag-and-drop functionality validation
- Real-time status update verification
- Results display formatting confirmation
- Cross-browser compatibility testing

## Deployment Architecture

### Local Development
- React development server for frontend
- LocalStack or AWS SAM for local Lambda testing
- CDK for infrastructure deployment

### Production Deployment
- CDK deployment to AWS account
- Environment-specific configuration
- Monitoring and logging setup
