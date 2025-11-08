# AWS Product Image OCR Processing System

## Overview

An AWS-based serverless system that automatically extracts product specifications from uploaded images using Amazon Bedrock's Claude model. The system provides a React frontend for image upload and displays extracted product data stored in DynamoDB.

## Features

- **Automatic OCR Processing**: Upload product images and automatically extract specifications
- **AI-Powered Analysis**: Uses Claude model via Amazon Bedrock for intelligent data extraction
- **Real-time Status Updates**: Track processing progress in the web interface
- **Structured Data Storage**: Extracted data saved as JSON in DynamoDB
- **Simple React Frontend**: Drag-and-drop image upload with results display

## Architecture

- **Frontend**: React application with drag-and-drop upload interface
- **Backend**: AWS Lambda functions for processing and API endpoints
- **Storage**: S3 for images, DynamoDB for extracted product data
- **AI/ML**: Amazon Bedrock with Claude model for OCR processing
- **Infrastructure**: AWS CDK for deployment and resource management

## Project Structure

```
product-image-ocr-110720251848/
├── specs/                    # Project specifications
│   ├── requirements.md       # User stories and acceptance criteria
│   ├── design.md            # Technical architecture and design
│   └── tasks.md             # Implementation plan and tasks
├── src/                     # Source code
├── tests/                   # Test files
├── cdk-app/                 # CDK infrastructure code
├── frontend/                # React frontend application
├── pricing/                 # Cost analysis and estimates
├── generated-diagrams/      # Architecture diagrams
├── qr-code/                # QR codes for quick access
└── README.md               # This file
```

## Getting Started

1. **Review Specifications**: Start with the files in the `specs/` directory
2. **Setup Infrastructure**: Deploy AWS resources using CDK
3. **Build Frontend**: Set up React application for image upload
4. **Test End-to-End**: Use sample images from `~/ea_sample_docs/ocr`

## Extracted Product Data

The system extracts the following product specifications:
- Product name
- Brand
- Category
- Price
- Dimensions
- Weight
- Description
- Additional visible details

## Testing

The system includes comprehensive testing requirements:
- End-to-end workflow testing with sample images
- UI testing for drag-and-drop functionality
- Real-time status update validation
- API endpoint accessibility verification
- DynamoDB data persistence confirmation

## Security

- IAM roles with least privilege permissions
- Secure S3 storage with proper access controls
- API endpoints with CORS configuration
- Encrypted data storage in DynamoDB
