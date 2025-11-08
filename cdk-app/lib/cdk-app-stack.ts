import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';

export class ProductImageOcrStack110720251848 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '110720251848';

    // S3 bucket for image storage
    const imageBucket = new s3.Bucket(this, `ImageBucket${suffix}`, {
      bucketName: `product-images-${suffix}`,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
        allowedOrigins: ['*'],
        allowedHeaders: ['*'],
      }],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // DynamoDB table for product specifications
    const productTable = new dynamodb.Table(this, `ProductTable${suffix}`, {
      tableName: `ProductSpecifications${suffix}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Enable auto scaling
    productTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });
    productTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });

    // Lambda function for OCR processing
    const ocrFunction = new lambda.Function(this, `OcrFunction${suffix}`, {
      functionName: `product-ocr-processor-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient, PutItemCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const s3 = new S3Client({});
const dynamodb = new DynamoDBClient({});
const bedrock = new BedrockRuntimeClient({});

exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));
  
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\\+/g, ' '));
    const imageId = key.split('/').pop().split('.')[0];
    
    try {
      // Update status to processing
      await dynamodb.send(new UpdateItemCommand({
        TableName: '${productTable.tableName}',
        Key: { id: { S: imageId } },
        UpdateExpression: 'SET processingStatus = :status, processedTimestamp = :timestamp',
        ExpressionAttributeValues: {
          ':status': { S: 'processing' },
          ':timestamp': { S: new Date().toISOString() }
        }
      }));

      // Get image from S3
      const getObjectResponse = await s3.send(new GetObjectCommand({
        Bucket: bucket,
        Key: key
      }));
      
      const imageBytes = await getObjectResponse.Body.transformToByteArray();
      const base64Image = Buffer.from(imageBytes).toString('base64');

      // Call Bedrock Claude model
      const prompt = \`Analyze this product image and extract the following information in JSON format:
{
  "productName": "exact product name",
  "brand": "brand name",
  "category": "product category",
  "price": "price if visible",
  "dimensions": "dimensions if visible",
  "weight": "weight if visible", 
  "description": "detailed product description",
  "additionalDetails": "any other visible product details"
}

Only return valid JSON, no additional text.\`;

      const bedrockResponse = await bedrock.send(new InvokeModelCommand({
        modelId: 'us.anthropic.claude-3-5-sonnet-20241022-v2:0',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: [{
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: base64Image
              }
            }, {
              type: 'text',
              text: prompt
            }]
          }]
        })
      }));

      const responseBody = JSON.parse(new TextDecoder().decode(bedrockResponse.body));
      const extractedText = responseBody.content[0].text;
      
      let extractedData;
      try {
        extractedData = JSON.parse(extractedText);
      } catch (e) {
        // Fallback parsing if JSON is wrapped in markdown
        const jsonMatch = extractedText.match(/\{[\s\S]*\}/);
        extractedData = jsonMatch ? JSON.parse(jsonMatch[0]) : { error: 'Failed to parse response' };
      }

      // Save to DynamoDB
      await dynamodb.send(new UpdateItemCommand({
        TableName: '${productTable.tableName}',
        Key: { id: { S: imageId } },
        UpdateExpression: 'SET extractedData = :data, processingStatus = :status, processedTimestamp = :timestamp',
        ExpressionAttributeValues: {
          ':data': { S: JSON.stringify(extractedData) },
          ':status': { S: 'completed' },
          ':timestamp': { S: new Date().toISOString() }
        }
      }));

      console.log('Successfully processed image:', imageId);
      
    } catch (error) {
      console.error('Error processing image:', error);
      
      // Update status to failed
      await dynamodb.send(new UpdateItemCommand({
        TableName: '${productTable.tableName}',
        Key: { id: { S: imageId } },
        UpdateExpression: 'SET processingStatus = :status, errorMessage = :error, processedTimestamp = :timestamp',
        ExpressionAttributeValues: {
          ':status': { S: 'failed' },
          ':error': { S: error.message },
          ':timestamp': { S: new Date().toISOString() }
        }
      }));
    }
  }
};
      `),
      timeout: cdk.Duration.minutes(5),
      memorySize: 1024,
    });

    // Grant permissions to OCR function
    imageBucket.grantRead(ocrFunction);
    productTable.grantWriteData(ocrFunction);
    
    ocrFunction.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['bedrock:InvokeModel'],
      resources: [
        'arn:aws:bedrock:*:*:inference-profile/us.anthropic.claude-3-5-sonnet-20241022-v2:0',
        'arn:aws:bedrock:*::foundation-model/anthropic.claude-3-5-sonnet-20241022-v2:0'
      ]
    }));

    // S3 trigger for OCR function
    imageBucket.addEventNotification(s3.EventType.OBJECT_CREATED, new s3n.LambdaDestination(ocrFunction));

    // Upload Lambda function
    const uploadFunction = new lambda.Function(this, `UploadFunction${suffix}`, {
      functionName: `product-upload-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');

const s3 = new S3Client({});
const dynamodb = new DynamoDBClient({});

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'OPTIONS,POST,GET'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const imageId = Date.now().toString();
    const key = \`images/\${imageId}.jpg\`;
    
    // Create presigned URL for upload
    const command = new PutObjectCommand({
      Bucket: '${imageBucket.bucketName}',
      Key: key,
      ContentType: 'image/jpeg'
    });
    
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
    
    // Create initial record in DynamoDB
    await dynamodb.send(new PutItemCommand({
      TableName: '${productTable.tableName}',
      Item: {
        id: { S: imageId },
        imageUrl: { S: \`s3://${imageBucket.bucketName}/\${key}\` },
        uploadTimestamp: { S: new Date().toISOString() },
        processingStatus: { S: 'pending' }
      }
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        id: imageId,
        uploadUrl: uploadUrl,
        status: 'pending'
      })
    };
  } catch (error) {
    console.error('Upload error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      timeout: cdk.Duration.seconds(30),
    });

    imageBucket.grantWrite(uploadFunction);
    productTable.grantWriteData(uploadFunction);

    // Status check Lambda function
    const statusFunction = new lambda.Function(this, `StatusFunction${suffix}`, {
      functionName: `product-status-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { DynamoDBClient, GetItemCommand } = require('@aws-sdk/client-dynamodb');

const dynamodb = new DynamoDBClient({});

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'OPTIONS,POST,GET'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const id = event.pathParameters.id;
    
    const result = await dynamodb.send(new GetItemCommand({
      TableName: '${productTable.tableName}',
      Key: { id: { S: id } }
    }));

    if (!result.Item) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Item not found' })
      };
    }

    const item = {
      id: result.Item.id.S,
      status: result.Item.processingStatus.S,
      uploadTimestamp: result.Item.uploadTimestamp.S,
      processedTimestamp: result.Item.processedTimestamp?.S,
      extractedData: result.Item.extractedData?.S ? JSON.parse(result.Item.extractedData.S) : null,
      errorMessage: result.Item.errorMessage?.S
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(item)
    };
  } catch (error) {
    console.error('Status error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      timeout: cdk.Duration.seconds(30),
    });

    productTable.grantReadData(statusFunction);

    // API Gateway
    const api = new apigateway.RestApi(this, `ProductOcrApi${suffix}`, {
      restApiName: `product-ocr-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'X-Amz-Date', 'Authorization', 'X-Api-Key'],
      },
    });

    const uploadIntegration = new apigateway.LambdaIntegration(uploadFunction);
    const statusIntegration = new apigateway.LambdaIntegration(statusFunction);

    api.root.addResource('upload').addMethod('POST', uploadIntegration);
    const statusResource = api.root.addResource('status');
    statusResource.addResource('{id}').addMethod('GET', statusIntegration);

    // Output API endpoint
    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: api.url,
      description: 'API Gateway endpoint URL',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: imageBucket.bucketName,
      description: 'S3 bucket name for images',
    });
  }
}
