import { Listing, PropertyType } from '@/types';
import { mockListings } from '@/data/mockData';

export interface ListingFilterOptions {
  searchQuery?: string;
  sortBy?: 'newest' | 'rent-asc' | 'rent-desc';
  location?: string;
  minRent?: number;
  maxRent?: number;
  propertyType?: PropertyType;
  bedrooms?: string;
  bathrooms?: string;
  amenities?: {
    lift?: boolean;
    parking?: boolean;
    generator?: boolean;
    gasSupply?: boolean;
    furnished?: boolean;
  };
  verifiedOnly?: boolean;
}

/**
 * Service to handle Listing data retrieval and operations.
 * Currently uses local mock data; easily swappable with backend API routes / database calls.
 */
class ListingService {
  private listings: Listing[] = [...mockListings];

  async getListings(filters: ListingFilterOptions = {}): Promise<Listing[]> {
    // Simulate slight network latency for realistic feel
    await new Promise((resolve) => setTimeout(resolve, 80));

    return this.listings
      .filter((item) => {
        if (filters.searchQuery?.trim()) {
          const q = filters.searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchLocation = item.location.toLowerCase().includes(q);
          if (!matchTitle && !matchLocation) return false;
        }

        if (filters.location?.trim()) {
          const loc = filters.location.toLowerCase();
          if (
            !item.location.toLowerCase().includes(loc) &&
            !item.area.toLowerCase().includes(loc)
          ) {
            return false;
          }
        }

        if (filters.minRent !== undefined && item.rent < filters.minRent) return false;
        if (filters.maxRent !== undefined && item.rent > filters.maxRent) return false;

        if (filters.propertyType && filters.propertyType !== 'Any' && item.propertyType !== filters.propertyType) {
          return false;
        }

        if (filters.bedrooms && filters.bedrooms !== 'Any') {
          if (filters.bedrooms === '4+' ? item.beds < 4 : item.beds !== Number(filters.bedrooms)) {
            return false;
          }
        }

        if (filters.bathrooms && filters.bathrooms !== 'Any') {
          if (filters.bathrooms === '3+' ? item.baths < 3 : item.baths !== Number(filters.bathrooms)) {
            return false;
          }
        }

        if (filters.amenities) {
          if (filters.amenities.lift && !item.amenities.lift) return false;
          if (filters.amenities.parking && !item.amenities.parking) return false;
          if (filters.amenities.generator && !item.amenities.generator) return false;
          if (filters.amenities.gasSupply && !item.amenities.gasSupply) return false;
          if (filters.amenities.furnished && !item.amenities.furnished) return false;
        }

        if (filters.verifiedOnly && !item.verified) return false;

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'rent-asc') return a.rent - b.rent;
        if (filters.sortBy === 'rent-desc') return b.rent - a.rent;
        return 0;
      });
  }

  async getListingById(id: string): Promise<Listing | null> {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return this.listings.find((item) => item.id === id) || null;
  }
}

export const listingService = new ListingService();
