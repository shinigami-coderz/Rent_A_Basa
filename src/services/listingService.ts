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
    const found = this.listings.find((item) => item.id === id);
    if (!found) return null;

    // Provide rich fallback metadata for detailed view if not explicitly provided
    return {
      ...found,
      description:
        found.description ||
        `Bright, spacious, and well-ventilated ${found.beds}-bedroom ${found.propertyType.toLowerCase()} situated in a calm residential lane in ${found.area}, Dhaka. Includes wide south-facing balconies, generous open drawing-dining area, and clean tiled interior throughout. Close to top schools, supermarkets, clinics, and transit links.`,
      floor: found.floor || '4th Floor (Unit 4B)',
      totalFloors: found.totalFloors || 7,
      facing: found.facing || 'South-East',
      balconies: found.balconies || (found.beds >= 3 ? 2 : 1),
      securityDeposit: found.securityDeposit || found.rent * 2,
      serviceCharge: found.serviceCharge || 3500,
      landlordName: found.landlordName || 'Mr. Karim Chowdhury',
      landlordPhone: found.landlordPhone || '+880 1711-XXXXXX',
      landlordEmail: found.landlordEmail || 'landlord@rentabasa.com',
      landlordVerified: found.landlordVerified ?? true,
      amenities: {
        lift: true,
        parking: true,
        generator: true,
        gasSupply: true,
        furnished: false,
        cctv: true,
        securityGuard: true,
        intercom: true,
        ...found.amenities,
      },
    };
  }
}

export const listingService = new ListingService();
