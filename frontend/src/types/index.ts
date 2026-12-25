export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  _count?: { products: number };
}

export interface ProductImage {
  id: string;
  url: string;
  altText?: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  weightLabel: string;
  weightGrams: number;
  flavour?: string;
  price: string | number;
  discountPrice?: string | number | null;
  stockQuantity: number;
  isAvailable: boolean;
}

export interface Review {
  id: string;
  rating: number;
  title?: string;
  comment: string;
  photos?: string[];
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: { name: string; avatarUrl?: string };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  basePrice: string | number;
  discountPrice?: string | number | null;
  flavour: string;
  isEggless: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isAvailable: boolean;
  ingredientsSummary?: string;
  allergens?: string;
  storageInstructions?: string;
  shelfLife?: string;
  averageRating: string | number;
  reviewCount: number;
  salesCount: number;
  category: Category;
  images: ProductImage[];
  variants: ProductVariant[];
  reviews?: Review[];
}

export interface CustomCakeConfig {
  flavour: string;
  weightLabel: '500g' | '1kg' | '1.5kg' | '2kg' | '3kg';
  shape: string;
  designStyle: string;
  colourPalette: string;
  isEggless: boolean;
  creamType: string;
  filling: string;
  cakeMessage?: string;
  referenceImageUrl?: string;
  deliveryDate?: string;
  deliveryTime?: string;
  calculatedPrice: number;
}

export interface CartItemLocal {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  variantId?: string | null;
  variantLabel?: string | null;
  quantity: number;
  unitPrice: number;
  customCake?: CustomCakeConfig;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  loyaltyPoints: number;
  referralCode: string;
  isEmailVerified?: boolean;
  preferences?: Record<string, unknown>;
  notificationSettings?: Record<string, boolean>;
}
