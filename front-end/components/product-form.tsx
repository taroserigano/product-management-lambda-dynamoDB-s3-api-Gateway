// ==================== Product Form Component ====================
// This component renders a form for creating new products with validation

// 'use client' directive - tells Next.js this is a Client Component (uses browser APIs)
"use client";

// Import React hooks for managing state
import { useState } from "react";
// Import react-hook-form for form handling and validation
import { useForm } from "react-hook-form";
// Import Zod resolver to integrate Zod validation with react-hook-form
import { zodResolver } from "@hookform/resolvers/zod";
// Import Zod for schema-based validation
import * as z from "zod";
// Import UI components from shadcn/ui component library
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// Import custom hook for creating products (uses TanStack Query)
import { useCreateProduct } from "@/lib/hooks";
// Import custom image upload component
import { ImageUpload } from "@/components/image-upload";

// ==================== Validation Schema ====================
// Define Zod schema for form validation
// This ensures all fields meet requirements before submission
const productSchema = z.object({
  name: z.string().min(1, "Product name is required"), // Required, non-empty string
  description: z.string().min(1, "Description is required"), // Required, non-empty string
  price: z.number().min(0, "Price must be positive"), // Required, non-negative number
  imageFile: z
    .any()
    .refine((file) => file !== null, "Product image is required"), // Required file
});

// ==================== TypeScript Type ====================
// Infer TypeScript type from Zod schema for type safety
type ProductFormData = z.infer<typeof productSchema>;

// ==================== Product Form Component ====================
export function ProductForm() {
  // === TanStack Query Mutation Hook ===
  // This hook handles API calls, loading states, and cache invalidation
  const createProduct = useCreateProduct();

  // === Local State ===
  // Track form submission state separately for UI control
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Store the selected image file (File object from input)
  const [imageFile, setImageFile] = useState<File | null>(null);

  // === React Hook Form Setup ===
  // Destructure methods from useForm hook
  const {
    register, // Function to register input fields
    handleSubmit, // Wraps submit handler with validation
    reset, // Function to reset form to default values
    formState: { errors }, // Validation errors object
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema), // Use Zod for validation
    defaultValues: {
      name: "",
      description: "",
      price: 0,
    },
  });

  // === Form Submit Handler ===
  // Called when form is submitted and validation passes
  const onSubmit = async (data: ProductFormData) => {
    setIsSubmitting(true); // Show loading state
    try {
      // Call the mutation to create product via API
      await createProduct.mutateAsync({
        name: data.name,
        description: data.description,
        price: data.price,
        imageFile: imageFile, // Include the image file
      });

      // === Reset Form on Success ===
      // Clear all form fields
      reset({
        name: "",
        description: "",
        price: 0,
      });
      setImageFile(null); // Clear image file
    } finally {
      setIsSubmitting(false); // Reset loading state
    }
  };

  // ==================== Render Form ====================
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Product</CardTitle>
      </CardHeader>
      <CardContent>
        {/* === Form Element === */}
        {/* handleSubmit wraps onSubmit with validation logic */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* === Product Name Field === */}
          <div className="space-y-2">
            <Label htmlFor="name">Product Name *</Label>
            {/* register('name') connects this input to react-hook-form */}
            <Input
              id="name"
              {...register("name")}
              placeholder="Enter product name"
              className={errors.name ? "border-red-500" : ""} // Red border if error
            />
            {/* Display validation error if present */}
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          {/* === Product Description Field === */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder="Enter product description"
              rows={3}
              className={errors.description ? "border-red-500" : ""}
            />
            {errors.description && (
              <p className="text-sm text-red-500">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* === Product Price Field === */}
          <div className="space-y-2">
            <Label htmlFor="price">Price *</Label>
            {/* type='number' for numeric input, valueAsNumber converts string to number */}
            <Input
              id="price"
              type="number"
              step="0.01" // Allow decimal values
              min="0" // Prevent negative numbers
              {...register("price", { valueAsNumber: true })} // Convert to number
              placeholder="0.00"
              className={errors.price ? "border-red-500" : ""}
            />
            {errors.price && (
              <p className="text-sm text-red-500">{errors.price.message}</p>
            )}
          </div>

          {/* === Image Upload Component === */}
          {/* Custom component handles file selection and preview */}
          <ImageUpload
            onImageChange={setImageFile} // Callback to update imageFile state
            currentImage={
              imageFile ? URL.createObjectURL(imageFile) : undefined
            } // Create preview URL
            error={errors.imageFile?.message as string} // Display validation error
          />

          {/* === Submit Button === */}
          {/* Disabled during submission or when mutation is pending */}
          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || createProduct.isPending}
          >
            {/* Dynamic button text based on loading state */}
            {isSubmitting || createProduct.isPending
              ? "Creating..."
              : "Create Product"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
