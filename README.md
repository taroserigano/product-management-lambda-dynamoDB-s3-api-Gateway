# AWS Product Management Application

A full-stack serverless product management application built with AWS CDK, Lambda, DynamoDB, S3, and Next.js. This application allows users to create, view, and delete products with images.

![Architecture](https://img.shields.io/badge/AWS-CDK-orange) ![Next.js](https://img.shields.io/badge/Next.js-15.3.4-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
<img width="1805" height="961" alt="image" src="https://github.com/user-attachments/assets/2ba0613d-2da9-4976-b695-0621e52d5dc0" />

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [API Endpoints](#api-endpoints)
- [Environment Variables](#environment-variables)
- [Development](#development)
- [Learn More](#learn-more)

## ✨ Features

- ✅ Create products with name, description, price, and image
- ✅ Upload images to S3 with automatic base64 encoding
- ✅ View all products in a responsive grid layout
- ✅ Delete products with confirmation dialog
- ✅ Real-time updates with TanStack Query
- ✅ Form validation with Zod
- ✅ Toast notifications for user feedback
- ✅ Serverless architecture with AWS Lambda
- ✅ Infrastructure as Code with AWS CDK

## 🏗️ Architecture

### Backend Architecture (AWS)

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   Client    │─────▶│ API Gateway  │─────▶│   Lambda    │
│  (Browser)  │      │  (HTTP API)  │      │  Functions  │
└─────────────┘      └──────────────┘      └─────────────┘
                                                   │
                                          ┌────────┴────────┐
                                          ▼                 ▼
                                    ┌──────────┐      ┌─────────┐
                                    │ DynamoDB │      │   S3    │
                                    │  Table   │      │ Bucket  │
                                    └──────────┘      └─────────┘
```

### Components

- **API Gateway (HTTP API)**: RESTful API with CORS enabled
- **Lambda Functions**: 
  - `createProduct`: Handles product creation with image upload
  - `getAllProducts`: Retrieves all products sorted by date
  - `deleteProduct`: Deletes product and associated image
- **DynamoDB**: NoSQL database for product metadata
- **S3**: Object storage for product images with public read access
- **CloudWatch**: Automatic logging for all Lambda functions

### Frontend Architecture

- **Next.js 15**: React framework with App Router and Turbopack
- **TanStack Query**: Server state management with caching
- **React Hook Form**: Form handling with validation
- **Zod**: Schema validation
- **shadcn/ui**: Component library with Tailwind CSS

## 🛠️ Tech Stack

### Backend
- **AWS CDK** (v2.202.0) - Infrastructure as Code
- **AWS Lambda** (Node.js 22.x) - Serverless functions
- **AWS DynamoDB** - NoSQL database
- **AWS S3** - Object storage
- **AWS API Gateway V2** - HTTP API
- **TypeScript** - Type-safe infrastructure code

### Frontend
- **Next.js** (15.3.4) - React framework
- **React** (19.0.0) - UI library
- **TypeScript** - Type safety
- **TanStack Query** (v5) - Data fetching and caching
- **React Hook Form** - Form management
- **Zod** - Schema validation
- **shadcn/ui** - UI components
- **Tailwind CSS** - Styling
- **Axios** - HTTP client

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **AWS CLI** configured with credentials
- **AWS CDK** CLI (`npm install -g aws-cdk`)
- **Git**

### AWS Account Setup

1. Create an AWS account (if you don't have one)
2. Configure AWS CLI with your credentials:
   ```bash
   aws configure
   ```
3. Ensure you have permissions to create:
   - Lambda functions
   - DynamoDB tables
   - S3 buckets
   - API Gateway APIs
   - IAM roles and policies

## 📁 Project Structure

```
04-product-management/
├── product-management/          # Backend (AWS CDK)
│   ├── bin/
│   │   └── product-management.ts    # CDK app entry point
│   ├── lib/
│   │   └── product-management-stack.ts  # Infrastructure definition
│   ├── src/
│   │   ├── lambda/
│   │   │   └── products/
│   │   │       ├── createProduct.ts     # Create product Lambda
│   │   │       ├── getAllProducts.ts    # Get all products Lambda
│   │   │       └── deleteProduct.ts     # Delete product Lambda
│   │   └── types/
│   │       └── product.ts               # TypeScript types
│   ├── cdk.json                 # CDK configuration
│   └── package.json
│
└── front-end/                   # Frontend (Next.js)
    ├── app/
    │   ├── page.tsx             # Home page
    │   ├── layout.tsx           # Root layout
    │   └── providers.tsx        # Query client provider
    ├── components/
    │   ├── product-form.tsx     # Product creation form
    │   ├── product-list.tsx     # Product list display
    │   ├── image-upload.tsx     # Image upload component
    │   └── ui/                  # shadcn/ui components
    ├── lib/
    │   ├── api.ts               # API client
    │   ├── hooks.ts             # TanStack Query hooks
    │   └── utils.ts             # Utility functions
    ├── next.config.ts           # Next.js configuration
    └── package.json
```

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd 04-product-management
```

### 2. Install Backend Dependencies

```bash
cd product-management
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../front-end
npm install
```

## 🌐 Deployment

### Backend Deployment (AWS CDK)

1. **Bootstrap AWS CDK** (first time only):
   ```bash
   cd product-management
   cdk bootstrap
   ```

2. **Build TypeScript**:
   ```bash
   npm run build
   ```

3. **Deploy to AWS**:
   ```bash
   npx cdk deploy
   ```

4. **Note the API URL** from the deployment outputs:
   ```
   Outputs:
   ProductManagementStackV2.ApiUrl = https://xxxxxx.execute-api.us-east-2.amazonaws.com
   ProductManagementStackV2.BucketName = productmanagementstackv2-xxxxx
   ```

### Frontend Deployment

1. **Update API URL** in `front-end/lib/api.ts`:
   ```typescript
   const API_BASE_URL = "https://your-api-gateway-url.amazonaws.com";
   ```

2. **Run Development Server**:
   ```bash
   cd front-end
   npm run dev
   ```

3. **Access the Application**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Deployment (Frontend)

For production, you can deploy to:
- **Vercel**: `npx vercel`
- **AWS Amplify**: Connect your GitHub repository
- **Netlify**: `netlify deploy`
- **AWS S3 + CloudFront**: Build and upload static files

## 🔌 API Endpoints

### Base URL
```
https://<api-gateway-id>.execute-api.<region>.amazonaws.com
```

### Endpoints

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `POST` | `/products` | Create a new product | `{ name, description, price, imageData }` |
| `GET` | `/products` | Get all products | None |
| `DELETE` | `/products/{id}` | Delete a product | None |

### Example Requests

#### Create Product
```bash
curl -X POST https://your-api-url/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sample Product",
    "description": "This is a sample product",
    "price": 29.99,
    "imageData": "data:image/png;base64,iVBORw0KG..."
  }'
```

#### Get All Products
```bash
curl https://your-api-url/products
```

#### Delete Product
```bash
curl -X DELETE https://your-api-url/products/{product-id}
```

## 🔐 Environment Variables

### Backend (Lambda)
Environment variables are automatically set by CDK:
- `PRODUCTS_TABLE_NAME`: DynamoDB table name
- `PRODUCT_IMAGES_BUCKET_NAME`: S3 bucket name
- `AWS_REGION`: AWS region

### Frontend
Update in `front-end/lib/api.ts`:
- `API_BASE_URL`: Your API Gateway URL

## 💻 Development

### Running Backend Locally

AWS CDK doesn't support local Lambda execution directly. Consider using:
- **SAM CLI** for local testing
- **LocalStack** for local AWS services

### Running Frontend Locally

```bash
cd front-end
npm run dev
```

### Code Structure & Comments

This codebase includes **extensive line-by-line comments** to help you learn:

- **AWS CDK Stack** (`product-management-stack.ts`): Learn how to define infrastructure
- **Lambda Functions**: Understand serverless patterns, AWS SDK usage, error handling
- **API Client** (`api.ts`): HTTP requests, base64 encoding, TypeScript interfaces
- **React Hooks** (`hooks.ts`): TanStack Query patterns, cache management
- **React Components**: Form handling, validation, state management

### Useful Commands

#### Backend
```bash
npm run build          # Compile TypeScript
npm run watch          # Watch for changes
cdk synth              # Generate CloudFormation template
cdk diff               # Compare deployed stack with current state
cdk destroy            # Delete all resources
```

#### Frontend
```bash
npm run dev            # Start development server
npm run build          # Build for production
npm run start          # Start production server
npm run lint           # Run ESLint
```

## 📚 Learn More

### AWS Resources
- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [AWS Lambda Documentation](https://docs.aws.amazon.com/lambda/)
- [DynamoDB Documentation](https://docs.aws.amazon.com/dynamodb/)
- [S3 Documentation](https://docs.aws.amazon.com/s3/)

### Frontend Resources
- [Next.js Documentation](https://nextjs.org/docs)
- [TanStack Query](https://tanstack.com/query/latest)
- [React Hook Form](https://react-hook-form.com/)
- [shadcn/ui](https://ui.shadcn.com/)

## 🐛 Troubleshooting

### S3 Images Not Loading (403 Forbidden)
- Ensure S3 bucket policy allows public read access
- Check `BlockPublicAccess` settings in CDK stack
- Verify image URLs in Next.js config `remotePatterns`

### CORS Errors
- Verify API Gateway CORS configuration in CDK stack
- Check `allowOrigins` includes your frontend URL

### Lambda Timeout
- Increase timeout in CDK stack (default: 30 seconds)
- Check CloudWatch Logs for detailed errors

### Build Errors
- Ensure Node.js version is 18 or higher
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 👤 Author

Your Name - [Your GitHub Profile](https://github.com/yourusername)

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## ⭐ Show Your Support

Give a ⭐️ if this project helped you learn AWS and serverless architecture!

---

**Built with ❤️ using AWS, TypeScript, and Next.js**
