// Import AWS CDK core library - provides fundamental constructs like Stack, Duration, RemovalPolicy
import * as cdk from "aws-cdk-lib";
// Import Construct base class - all CDK resources inherit from this
import { Construct } from "constructs";
// Import API Gateway V2 (HTTP API) - more modern, cheaper, and simpler than REST API
import * as apigatewayv2 from "aws-cdk-lib/aws-apigatewayv2";
// Import Lambda integrations for API Gateway - connects HTTP routes to Lambda functions
import * as apigatewayv2_integrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
// Import NodejsFunction - automatically bundles TypeScript/JavaScript Lambda code with esbuild
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
// Import Lambda runtime configurations (Node.js versions, execution environments)
import * as lambdaRuntime from "aws-cdk-lib/aws-lambda";
// Import DynamoDB - NoSQL database service for product data storage
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
// Import S3 - object storage service for product images
import * as s3 from "aws-cdk-lib/aws-s3";
// Import IAM - Identity and Access Management for permissions and policies
import * as iam from "aws-cdk-lib/aws-iam";
// Import Node.js path module for file system path operations
import * as path from "path";

// Define our main CloudFormation stack - this class represents all AWS resources
export class ProductManagementStack extends cdk.Stack {
  // Constructor receives: scope (parent), id (unique identifier), and optional props
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    // Call parent Stack constructor to initialize the CloudFormation stack
    // Call parent Stack constructor to initialize the CloudFormation stack
    super(scope, id, props);

    // ==================== DynamoDB Table ====================
    // Create a DynamoDB table to store product information (NoSQL database)
    const productsTable = new dynamodb.Table(
      this, // Parent construct (this stack)
      `${this.stackName}-Products-Table`, // Logical ID for CloudFormation
      {
        tableName: `${this.stackName}-Products-Table`, // Physical table name in AWS
        // Partition key: unique identifier for each product (like a primary key in SQL)
        partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
        // PAY_PER_REQUEST: only pay for actual read/write operations (no provisioned capacity)
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        // DESTROY: automatically delete the table when the stack is deleted (for dev/test)
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      }
    );

    // ==================== S3 Bucket ====================
    // Create an S3 bucket to store product images (object storage like a file system)
    const productImagesBucket = new s3.Bucket(
      this, // Parent construct
      `${this.stackName}-Product-Images-Bucket`, // Logical ID
      {
        // DESTROY: delete bucket when stack is deleted (BE CAREFUL in production!)
        removalPolicy: cdk.RemovalPolicy.DESTROY,
        // Automatically delete all objects in bucket before deleting the bucket itself
        autoDeleteObjects: true,
        // publicReadAccess: false means we control access via bucket policy (more secure)
        publicReadAccess: false,
        // Configure which public access features are blocked
        blockPublicAccess: new s3.BlockPublicAccess({
          blockPublicAcls: false, // Allow public ACLs (we're using bucket policy instead)
          blockPublicPolicy: false, // Allow public bucket policies (needed for our policy below)
          ignorePublicAcls: false, // Don't ignore public ACLs if they exist
          restrictPublicBuckets: false, // Allow public bucket configurations
        }),
        // CORS: Cross-Origin Resource Sharing - allows frontend to access S3 from different domain
        cors: [
          {
            // Allow GET (download), PUT (upload), POST, DELETE operations
            allowedMethods: [
              s3.HttpMethods.GET,
              s3.HttpMethods.PUT,
              s3.HttpMethods.POST,
              s3.HttpMethods.DELETE,
            ],
            allowedOrigins: ["*"], // Allow requests from any domain (* = wildcard)
            allowedHeaders: ["*"], // Allow any HTTP headers in requests
          },
        ],
      }
    );

    // Add a bucket policy to allow public read access to product images
    // This allows anyone on the internet to view/download images from the products/ folder
    productImagesBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW, // ALLOW access (vs DENY)
        principals: [new iam.AnyPrincipal()], // Anyone can access (* = public)
        actions: ["s3:GetObject"], // Only GET (read/download) - no write/delete
        // Only applies to files in products/ folder (not root or other folders)
        resources: [`${productImagesBucket.bucketArn}/products/*`],
      })
    );

    // ==================== Lambda Functions ====================
    // Lambda: serverless compute - runs code without managing servers
    // You only pay when code is running (per millisecond)

    // CREATE PRODUCT Lambda - handles product creation with image upload
    const createProductLambda = new NodejsFunction(
      this,
      `${this.stackName}-create-product-lambda`,
      {
        runtime: lambdaRuntime.Runtime.NODEJS_22_X, // Use Node.js version 22
        handler: "handler", // Function name to call (export named 'handler')
        // Path to TypeScript file - will be automatically bundled with dependencies
        entry: path.join(__dirname, "../src/lambda/products/createProduct.ts"),
        functionName: `${this.stackName}-create-product-lambda`, // AWS function name
        // Environment variables accessible in Lambda code via process.env
        environment: {
          PRODUCTS_TABLE_NAME: productsTable.tableName, // Pass DynamoDB table name
          PRODUCT_IMAGES_BUCKET_NAME: productImagesBucket.bucketName, // Pass S3 bucket name
        },
        timeout: cdk.Duration.seconds(60), // Max execution time (default is 3 seconds)
      }
    );

    // GET ALL PRODUCTS Lambda - retrieves list of all products
    const getAllProductsLambda = new NodejsFunction(
      this,
      `${this.stackName}-get-all-products-lambda`,
      {
        runtime: lambdaRuntime.Runtime.NODEJS_22_X,
        handler: "handler",
        entry: path.join(__dirname, "../src/lambda/products/getAllProducts.ts"),
        functionName: `${this.stackName}-get-all-products-lambda`,
        environment: {
          PRODUCTS_TABLE_NAME: productsTable.tableName, // Only needs table name (no S3)
        },
      }
    );

    // DELETE PRODUCT Lambda - removes product and its image
    const deleteProductLambda = new NodejsFunction(
      this,
      `${this.stackName}-delete-product-lambda`,
      {
        runtime: lambdaRuntime.Runtime.NODEJS_22_X,
        handler: "handler",
        entry: path.join(__dirname, "../src/lambda/products/deleteProduct.ts"),
        functionName: `${this.stackName}-delete-product-lambda`,
        environment: {
          PRODUCTS_TABLE_NAME: productsTable.tableName,
          PRODUCT_IMAGES_BUCKET_NAME: productImagesBucket.bucketName,
        },
      }
    );

    // ==================== IAM Permissions ====================
    // Grant Lambda functions permission to access DynamoDB and S3
    // CDK automatically creates IAM roles and policies

    // Grant createProductLambda permission to write (put/update items) to DynamoDB
    productsTable.grantWriteData(createProductLambda);
    // Grant getAllProductsLambda permission to read (scan/query) from DynamoDB
    productsTable.grantReadData(getAllProductsLambda);
    // Grant deleteProductLambda permission to both read and write (to delete items)
    productsTable.grantReadWriteData(deleteProductLambda);

    // Grant createProductLambda permission to upload (put) files to S3
    productImagesBucket.grantWrite(createProductLambda);
    // Grant deleteProductLambda permission to delete files from S3
    productImagesBucket.grantWrite(deleteProductLambda);

    // ==================== API Gateway ====================
    // HTTP API: creates REST endpoints that trigger Lambda functions
    // This is the entry point for all frontend requests
    const api = new apigatewayv2.HttpApi(this, `${this.stackName}-API`, {
      apiName: `${this.stackName}-API`, // Name shown in AWS console
      // CORS configuration: allows frontend (different domain) to call this API
      corsPreflight: {
        allowHeaders: ["*"], // Accept any HTTP headers (Content-Type, Authorization, etc.)
        allowMethods: [apigatewayv2.CorsHttpMethod.ANY], // Allow GET, POST, DELETE, PUT, etc.
        allowOrigins: ["*"], // Allow requests from any domain (use specific domains in production!)
      },
    });

    // ==================== API Routes ====================
    // Define HTTP endpoints and connect them to Lambda functions

    // POST /products - Create a new product
    api.addRoutes({
      path: "/products", // URL path
      methods: [apigatewayv2.HttpMethod.POST], // HTTP method
      // Integration: connects the route to a Lambda function
      integration: new apigatewayv2_integrations.HttpLambdaIntegration(
        "CreateProductIntegration", // Logical name
        createProductLambda // The Lambda function to invoke
      ),
    });

    // GET /products - Get all products
    api.addRoutes({
      path: "/products",
      methods: [apigatewayv2.HttpMethod.GET],
      integration: new apigatewayv2_integrations.HttpLambdaIntegration(
        "GetAllProductsIntegration",
        getAllProductsLambda
      ),
    });

    // DELETE /products/{id} - Delete a product by ID
    // {id} is a path parameter - e.g., /products/abc-123
    api.addRoutes({
      path: "/products/{id}",
      methods: [apigatewayv2.HttpMethod.DELETE],
      integration: new apigatewayv2_integrations.HttpLambdaIntegration(
        "DeleteProductIntegration",
        deleteProductLambda
      ),
    });

    // ==================== CloudFormation Outputs ====================
    // Outputs: values displayed after deployment and can be referenced by other stacks
    // These are printed in the terminal after 'cdk deploy'

    // Output the API Gateway URL so you know where to send requests
    new cdk.CfnOutput(this, "ApiGatewayUrl", {
      value: api.url!, // The ! tells TypeScript we're sure this value exists
      description: "API Gateway URL for the products API",
      exportName: `${this.stackName}-ApiGatewayUrl`, // Can be imported by other stacks
    });

    // Output the DynamoDB table name
    new cdk.CfnOutput(this, "ProductsTableName", {
      value: productsTable.tableName,
      description: "DynamoDB table name for products",
      exportName: `${this.stackName}-Products-TableName`,
    });

    // Output the S3 bucket name
    new cdk.CfnOutput(this, "ProductsImagesBucketName", {
      value: productImagesBucket.bucketName,
      description: "S3 Bucket name for product images",
      exportName: `${this.stackName}-Product-Images-BucketName`,
    });
  }
}
