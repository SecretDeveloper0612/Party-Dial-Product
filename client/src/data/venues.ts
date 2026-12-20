export interface Venue {
  id: string;
  name: string;
  location: string;
  city: string;
  type: string;
  capacity: number;
  price: number;
  rating: number;
  reviews: number;
  img: string;
  images?: string[];
  verified: boolean;
  popular: boolean;
  isNew: boolean;
  bestValue: boolean;
  amenities: string[];
  categories: string[];
  foodTypes: string[];
  canonicalPath?: string;
  altCategoryLabel?: string;
}

export const MOCK_VENUES: Venue[] = [];
