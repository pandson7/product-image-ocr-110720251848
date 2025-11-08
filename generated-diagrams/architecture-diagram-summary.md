# Product Image OCR Processing System - Architecture Diagrams

## Generated Diagrams

### 1. High-Level Architecture Diagram
**File:** `product-image-ocr-architecture.png`
**Description:** Shows the main system components and their relationships:

- **Frontend Layer:** User interface with React application
- **API Layer:** API Gateway with REST endpoints for upload, status, and results
- **Processing Layer:** Lambda function for OCR processing
- **Storage Layer:** S3 for images and DynamoDB for extracted data
- **AI/ML Layer:** Amazon Bedrock with Claude model for image analysis
- **Security Layer:** IAM roles and permissions

### 2. Detailed Data Flow Diagram
**File:** `product-image-ocr-detailed-flow.png`
**Description:** Comprehensive view of the complete data flow process:

1. User uploads image via React UI
2. Image stored in S3 bucket
3. S3 event triggers Lambda function
4. Lambda retrieves image and calls Bedrock
5. Claude model analyzes image and extracts product data
6. Results saved to DynamoDB
7. Frontend polls for status and retrieves results

## Key Architecture Components

### AWS Services Used:
- **Amazon S3:** Image storage with event notifications
- **AWS Lambda:** Serverless OCR processing function
- **Amazon DynamoDB:** NoSQL database for extracted product specifications
- **Amazon Bedrock:** Managed AI service for Claude model access
- **API Gateway:** REST API endpoints with CORS support
- **IAM:** Security roles and policies

### Data Flow Pattern:
- **Event-driven:** S3 upload triggers Lambda processing
- **Asynchronous:** Non-blocking image processing
- **RESTful APIs:** Standard HTTP endpoints for frontend integration
- **Serverless:** Auto-scaling compute with Lambda

### Security Features:
- IAM roles with least privilege access
- Secure API endpoints
- Encrypted data storage
- Proper CORS configuration

## Technical Implementation Notes

The architecture follows AWS Well-Architected Framework principles:
- **Reliability:** Event-driven processing with error handling
- **Security:** IAM-based access control and encryption
- **Performance:** Serverless auto-scaling
- **Cost Optimization:** Pay-per-use pricing model
- **Operational Excellence:** Managed services reduce operational overhead

Both diagrams are stored in the `generated-diagrams` directory and provide visual documentation for the system architecture and data flow patterns.
