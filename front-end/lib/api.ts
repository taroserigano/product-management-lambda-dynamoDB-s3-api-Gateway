// ==================== Frontend API Client ====================
// This file contains HTTP client configuration and API methods for product management

// Import axios for making HTTP requests to the backend
import axios from "axios";

// ==================== API Configuration ====================
// Base URL of the deployed AWS API Gateway endpoint
const API_BASE_URL = "https://aylncr6z31.execute-api.us-east-2.amazonaws.com";

// ==================== TypeScript Interfaces ====================

// Product interface - represents a product from the API
export interface Product {
  id?: string; // Unique identifier (UUID) - optional because new products don't have ID yet
  name: string; // Product name
  description: string; // Product description
  price: number; // Product price (number, not string)
  imageUrl: string; // S3 URL where image is stored (full URL)
  thumbnailUrl?: string; // Optional thumbnail image URL (not currently used)
  createdAt?: string; // ISO timestamp when product was created
  updatedAt?: string; // ISO timestamp when product was last updated
}

// CreateProductRequest - data sent from the form to create a new product
export interface CreateProductRequest {
  name: string; // Product name from form input
  description: string; // Product description from textarea
  price: number; // Product price from number input
  imageFile: File | null; // Image file from file input (browser File object)
}

// CreateProductResponse - response from the API after creating a product
export interface CreateProductResponse {
  message: string; // Success message from backend
  product: Product; // The created product with ID, imageUrl, timestamps, etc.
}

// ==================== Axios Instance ====================
// Create a configured axios instance with default settings
const api = axios.create({
  baseURL: API_BASE_URL, // All requests will use this base URL
  headers: {
    "Content-Type": "application/json", // Default content type for requests
  },
});

// ==================== API Methods ====================
// Object containing all API methods for product operations
export const productsApi = {
  // ===== Create Product =====
  // Uploads a new product with image to the backend
  createProduct: async (
    product: CreateProductRequest
  ): Promise<CreateProductResponse> => {
    // === Convert Image File to Base64 ===
    // The backend expects image data in base64 format (data URL)
    // FileReader API reads the file and converts it to base64 string
    let imageUrl: string | undefined;
    if (product.imageFile) {
      // Use Promise to handle FileReader's async operation
      imageUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        // onload fires when file is fully read
        reader.onload = () => resolve(reader.result as string);
        // readAsDataURL converts file to base64 data URL (e.g., "data:image/png;base64,...")
        reader.readAsDataURL(product.imageFile!);
      });
    }

    // === Prepare Request Payload ===
    // Transform CreateProductRequest to match backend's expected format
    const requestData = {
      name: product.name,
      description: product.description,
      price: product.price,
      imageData: imageUrl || "", // Base64 image data
    };

    // === Send POST Request ===
    // POST to /products endpoint with product data
    const response = await api.post<CreateProductResponse>(
      "/products",
      requestData
    );
    console.log(response.data); // Log response for debugging
    return response.data;
  },

  // ===== Get All Products =====
  // Fetches all products from the backend
  getProducts: async (): Promise<Product[]> => {
    // GET request to /products endpoint
    const response = await api.get<Product[]>("/products");
    return response.data; // Returns array of products
  },

  // ===== Delete Product =====
  // Removes a product by its ID
  removeProduct: async (
    productId: string
  ): Promise<{ message: string; productId: string }> => {
    // DELETE request to /products/{id} endpoint
    const response = await api.delete<{ message: string; productId: string }>(
      `/products/${productId}`
    );
    return response.data; // Returns confirmation message
  },
};
