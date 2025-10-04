// ==================== AWS Lambda Handler: Delete Product ====================
// This Lambda function handles DELETE /products/{id} requests to delete a product

// Import AWS Lambda types for event and response
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
// Import DynamoDB client for AWS DynamoDB operations
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
// Import DocumentClient with DeleteCommand (remove item) and GetCommand (retrieve item)
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";
// Import S3 client and DeleteObjectCommand for removing files
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
// Import TypeScript type for product records
import { ProductRecord } from "../../types/product";

// ==================== Initialize AWS SDK Clients ====================
// Create DynamoDB client (low-level client)
const dynamoClient = new DynamoDBClient({});
// Wrap with DocumentClient for easier data handling
const docClient = DynamoDBDocumentClient.from(dynamoClient);
// Create S3 client for file deletion
const s3Client = new S3Client({});

// ==================== Environment Variables ====================
// Get table/bucket names from Lambda environment (set in CDK stack)
const PRODUCTS_TABLE_NAME = process.env.PRODUCTS_TABLE_NAME!;
const PRODUCT_IMAGES_BUCKET_NAME = process.env.PRODUCT_IMAGES_BUCKET_NAME!;

// ==================== Main Lambda Handler ====================
// This function is invoked by API Gateway when someone makes a DELETE request
export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  console.log("Event :", event);
  try {
    // ==================== Extract Product ID from Path ====================
    // API Gateway passes URL path parameters in event.pathParameters
    // For DELETE /products/{id}, the {id} value is in pathParameters.id
    const productId = event.pathParameters?.id;

    // ===== Validate Product ID =====
    if (!productId) {
      return {
        statusCode: 400, // Bad Request
        body: JSON.stringify({ message: "Product ID is required" }),
      };
    }

    // ==================== Retrieve Product from DynamoDB ====================
    // We need to get the product first to find the image URL (S3 key)
    let product: ProductRecord;

    try {
      // Send GetCommand to retrieve a specific item by its primary key (id)
      const getResult = await docClient.send(
        new GetCommand({
          TableName: PRODUCTS_TABLE_NAME, // Which table to query
          Key: { id: productId }, // Primary key value to find
        })
      );

      // ===== Check if Product Exists =====
      // If Item is undefined, the product doesn't exist
      if (!getResult.Item) {
        return {
          statusCode: 404, // Not Found
          body: JSON.stringify({ message: "Product not found" }),
        };
      }

      // Cast the Item to ProductRecord type
      product = getResult.Item as ProductRecord;
    } catch (dynamoError) {
      // ===== Handle DynamoDB Retrieval Errors =====
      console.error("Error retrieving product from DynamoDB", dynamoError);
      return {
        statusCode: 500,
        body: JSON.stringify({ message: "Failed to retrieve product" }),
      };
    }

    // ==================== Delete Image from S3 ====================
    // If the product has an associated image, delete it from S3
    if (product.imageUrl) {
      try {
        // ===== Extract S3 Key from URL =====
        // imageUrl format: https://bucket-name.s3.amazonaws.com/products/abc-123.png
        // Split by '/' and take everything after the domain (index 3+)
        const urlParts = product.imageUrl.split("/");
        const s3Key = urlParts.slice(3).join("/"); // Result: "products/abc-123.png"

        // ===== Execute S3 Delete =====
        // Send DeleteObjectCommand to remove the image file
        await s3Client.send(
          new DeleteObjectCommand({
            Bucket: PRODUCT_IMAGES_BUCKET_NAME, // Which bucket
            Key: s3Key, // Which file to delete
          })
        );
        console.log("Image deleted from S3", s3Key);
      } catch (s3Error) {
        // ===== Handle S3 Delete Errors =====
        // Log error but don't fail the entire operation
        // The image might already be deleted or not exist
        console.error("Error deleting image from S3 :", s3Error);
        // Continue execution to delete the DynamoDB record
      }
    }

    // ==================== Delete Product from DynamoDB ====================
    try {
      // Send DeleteCommand to remove the item from the table
      await docClient.send(
        new DeleteCommand({
          TableName: PRODUCTS_TABLE_NAME, // Which table
          Key: { id: productId }, // Which item to delete (by primary key)
        })
      );
      console.log("Product deleted from DynamoDB", productId);
    } catch (dynamoError) {
      // ===== Handle DynamoDB Delete Errors =====
      console.error("Error deleting product from DynamoDB", dynamoError);
      return {
        statusCode: 500,
        body: JSON.stringify({ message: "Failed to delete product" }),
      };
    }

    // ==================== Return Success Response ====================
    // Return 200 OK with confirmation message
    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Product deleted successfully",
        productId,
      }),
    };
  } catch (error) {
    // ==================== Global Error Handler ====================
    // Catch any unexpected errors not handled above
    console.error("Error processing requests", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error" }),
    };
  }
};
