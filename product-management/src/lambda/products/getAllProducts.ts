// ==================== AWS Lambda Handler: Get All Products ====================
// This Lambda function handles GET /products requests to retrieve all products

// Import AWS Lambda types for event and response
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
// Import DynamoDB client for AWS DynamoDB operations
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
// Import DocumentClient and ScanCommand for retrieving all items
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
// Import TypeScript type for product records
import { ProductRecord } from "../../types/product";

// ==================== Initialize AWS SDK Clients ====================
// Create DynamoDB client (low-level client)
const dynamoClient = new DynamoDBClient({});
// Wrap with DocumentClient for easier data handling
const docClient = DynamoDBDocumentClient.from(dynamoClient);

// ==================== Environment Variables ====================
// Get table name from Lambda environment (set in CDK stack)
const PRODUCTS_TABLE_NAME = process.env.PRODUCTS_TABLE_NAME!;

// ==================== Main Lambda Handler ====================
// This function is invoked by API Gateway when someone makes a GET request
export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  console.log("Event received:", event);
  try {
    // ==================== Scan DynamoDB Table ====================
    // Scan operation retrieves ALL items from the table
    // Note: For large tables, consider using pagination or Query instead
    const scanResult = await docClient.send(
      new ScanCommand({
        TableName: PRODUCTS_TABLE_NAME, // Which table to scan
      })
    );

    // ==================== Process Results ====================
    // Extract items from scan result, default to empty array if no items
    const products: ProductRecord[] =
      (scanResult.Items as ProductRecord[]) || [];

    // ===== Sort by Creation Date =====
    // Sort products by createdAt timestamp (newest first)
    // getTime() converts Date to milliseconds for numeric comparison
    products.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    console.log(`Retrieved ${products.length} products from DynamoDB`);

    // ==================== Return Success Response ====================
    // Return 200 OK with array of products
    return {
      statusCode: 200,
      body: JSON.stringify(products),
    };
  } catch (error) {
    // ==================== Error Handler ====================
    // Log error details for debugging
    console.error("Error retrieving products : ", error);
    // Return 500 Internal Server Error
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error" }),
    };
  }
};
