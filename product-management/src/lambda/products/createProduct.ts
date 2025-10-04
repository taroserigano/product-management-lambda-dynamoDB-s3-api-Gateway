// ==================== AWS Lambda Handler: Create Product ====================
// This Lambda function handles POST /products requests to create new products with images

// Import AWS Lambda types for event and response
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
// Import DynamoDB client - base client for AWS DynamoDB operations
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
// Import Document Client - simpler interface for DynamoDB (handles data type conversions)
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
// Import S3 client and command for uploading files
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
// Import UUID library to generate unique IDs for products
import { v4 as uuidv4 } from "uuid";
// Import TypeScript types for type safety
import { Product, ProductRecord } from "../../types/product";

// ==================== Initialize AWS SDK Clients ====================
// Create DynamoDB client (low-level client)
const dynamoClient = new DynamoDBClient({});
// Wrap with DocumentClient for easier data handling (no need to specify types like {S: "value"})
const docClient = DynamoDBDocumentClient.from(dynamoClient);
// Create S3 client for file uploads
const s3Client = new S3Client({});

// ==================== Environment Variables ====================
// Get table/bucket names from Lambda environment (set in CDK stack)
// The ! tells TypeScript these values will definitely exist at runtime
const PRODUCTS_TABLE_NAME = process.env.PRODUCTS_TABLE_NAME!;
const PRODUCT_IMAGES_BUCKET_NAME = process.env.PRODUCT_IMAGES_BUCKET_NAME!;

// ==================== Main Lambda Handler ====================
// This function is invoked by API Gateway when someone makes a POST request
export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  // Log the incoming event for debugging (visible in CloudWatch Logs)
  console.log("Event received :", event);

  try {
    // ==================== Validate Request Body ====================
    // Check if request has a body
    if (!event.body) {
      return {
        statusCode: 400, // Bad Request
        body: JSON.stringify({ message: "request body is required" }),
      };
    }

    // Parse JSON string into Product object
    const product: Product = JSON.parse(event.body);

    // Validate all required fields are present
    if (
      !product.name ||
      !product.description ||
      typeof product.price !== "number" ||
      !product.imageData
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "All fields required : name, description, price and image",
        }),
      };
    }

    // ==================== Generate Unique ID and Timestamp ====================
    // Generate a unique ID for this product (UUID v4 format)
    const productId = uuidv4();
    // Get current timestamp in ISO format (e.g., "2025-10-04T12:00:00.000Z")
    const timestamp = new Date().toISOString();

    // ==================== Upload Image to S3 ====================
    // Declare imageUrl variable - will be populated after successful S3 upload
    let imageUrl: string;
    try {
      console.log("Starting S3 upload process...");
      console.log("Bucket name : ", PRODUCT_IMAGES_BUCKET_NAME);

      // ===== Extract Base64 Data =====
      // Remove the data URL prefix (e.g., "data:image/png;base64,") to get pure base64 string
      // This regex matches any image type: data:image/png;base64, or data:image/jpeg;base64, etc.
      const base64Data = product.imageData.replace(
        /^data:image\/[a-z]+;base64,/,
        ""
      );
      // Convert base64 string to binary Buffer (required for S3 upload)
      const imageBuffer = Buffer.from(base64Data, "base64");

      // ===== Determine File Extension =====
      // Check the data URL prefix to determine image format
      // Supports: JPEG (.jpg), PNG (.png), GIF (.gif), defaults to .jpg if unknown
      const fileExtension = product.imageData.includes("data:image/jpeg")
        ? "jpg"
        : product.imageData.includes("data:image/png")
        ? "png"
        : product.imageData.includes("data:image/gif")
        ? "gif"
        : "jpg";

      // ===== Create S3 Key (File Path) =====
      // S3 key format: products/uuid.extension (e.g., products/abc-123.png)
      const s3Key = `products/${productId}.${fileExtension}`;

      // Log upload details for debugging in CloudWatch
      console.log("S3 upload parameters :", {
        bucket: PRODUCT_IMAGES_BUCKET_NAME,
        key: s3Key,
        contentType: `image/${fileExtension}`,
        bufferSize: imageBuffer.length,
      });

      // ===== Execute S3 Upload =====
      // Send PutObjectCommand to store the image in S3
      await s3Client.send(
        new PutObjectCommand({
          Bucket: PRODUCT_IMAGES_BUCKET_NAME, // Destination bucket
          Key: s3Key, // File path within bucket
          Body: imageBuffer, // Binary image data
          ContentType: `image/${fileExtension}`, // MIME type for browser rendering
        })
      );

      // ===== Construct Public Image URL =====
      // Build the URL where the image can be accessed publicly
      // Format: https://bucket-name.s3.amazonaws.com/key
      imageUrl = `https://${PRODUCT_IMAGES_BUCKET_NAME}.s3.amazonaws.com/${s3Key}`;
      console.log("Image uploaded to S3 successfully :", imageUrl);
    } catch (s3Error: any) {
      // ===== Handle S3 Upload Errors =====
      // Log detailed error information to CloudWatch for debugging
      console.error("Error uploading image to S3", s3Error);
      console.error("S3 Error details", {
        message: s3Error.message, // Human-readable error message
        code: s3Error.code, // AWS error code (e.g., "AccessDenied")
        statusCode: s3Error.statusCode, // HTTP status code
        requestId: s3Error.requestId, // AWS request ID for support
        bucketName: PRODUCT_IMAGES_BUCKET_NAME,
      });
      // Return 500 Internal Server Error with error details
      return {
        statusCode: 500,
        body: JSON.stringify({
          message: "Failed to upload image",
          error: s3Error.message,
        }),
      };
    }

    // ==================== Create Product Record ====================
    // Construct the product object to save in DynamoDB
    const productRecord: ProductRecord = {
      id: productId, // Unique identifier (partition key in DynamoDB)
      name: product.name, // Product name
      description: product.description, // Product description
      price: product.price, // Product price (number)
      imageUrl: imageUrl, // S3 URL where image is stored
      createdAt: timestamp, // When product was created
      updatedAt: timestamp, // When product was last updated
    };

    // ==================== Save to DynamoDB ====================
    try {
      // Send PutCommand to insert/update product record in DynamoDB
      await docClient.send(
        new PutCommand({
          TableName: PRODUCTS_TABLE_NAME, // Which table to write to
          Item: productRecord, // The data to store
        })
      );
      console.log("Product stored in DynamoDB", productId);
    } catch (dynamodbError: any) {
      // ===== Handle DynamoDB Errors =====
      // Log error details for debugging
      console.error("Error storing product in DynamoDB :", dynamodbError);
      // Return 500 error if database write fails
      return {
        statusCode: 500,
        body: JSON.stringify({
          message: "Failed to store product",
          error: dynamodbError.message,
        }),
      };
    }

    // ==================== Return Success Response ====================
    // Return 201 Created status with the product record
    return {
      statusCode: 201,
      body: JSON.stringify({
        message: "Product created successfully",
        product: productRecord,
      }),
    };
  } catch (error) {
    // ==================== Global Error Handler ====================
    // Catch any unexpected errors not handled above
    console.error("Error processing request :", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error" }),
    };
  }
};
