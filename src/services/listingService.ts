import { Listing, PropertyType } from "@/types";
import { mockListings } from "@/data/mockData";
import { apiRequest } from "@/lib/apiClient";
import type { ListingWithPhotos } from "@/server/types/types.listing";

export interface ListingFilterOptions {
  searchQuery?: string;
  sortBy?: "newest" | "rent-asc" | "rent-desc";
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

const PROPERTY_TYPE_LABEL_MAP: Record<string, PropertyType> = {
  flat: "Flat",
  room: "Room",
  sublet: "Sublet",
  duplex: "Duplex",
};

function mapServerListingToFrontend(item: ListingWithPhotos): Listing {
  const amenitiesSet = new Set(item.amenities || []);
  const photos = (item.photos || []).map((p) => p.url).filter(Boolean);

  return {
    id: item.id,
    title: item.title,
    location: item.address ? `${item.area} · ${item.address}` : item.area,
    area: item.area,
    beds: item.bedrooms,
    baths: item.bathrooms,
    sqft: item.sqft ?? 0,
    rent: Number(item.monthly_rent_bdt),
    securityDeposit: Number(item.deposit_bdt),
    propertyType: PROPERTY_TYPE_LABEL_MAP[item.property_type] || "Flat",
    status: item.status,
    verified: Boolean((item as unknown as { author_nid_verified?: boolean }).author_nid_verified),
    description: item.description,
    availableFrom: (() => {
      const d = new Date(item.available_from);
      if (Number.isNaN(d.getTime())) {
        return String(item.available_from).slice(0, 10);
      }
      return d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
    })(),
    landlordId: item.author_id,
    landlordName: item.author_name || "Landlord",
    landlordPhone: item.author_phone || "",
    landlordEmail: (item as unknown as { author_email?: string }).author_email || "",
    landlordVerified: Boolean((item as unknown as { author_nid_verified?: boolean }).author_nid_verified),
    amenities: {
      lift: amenitiesSet.has("lift"),
      parking: amenitiesSet.has("parking"),
      generator: amenitiesSet.has("generator"),
      gasSupply: amenitiesSet.has("gas_line") || amenitiesSet.has("cylinder_gas"),
      furnished: amenitiesSet.has("furnished"),
      cctv: amenitiesSet.has("cctv"),
      securityGuard: amenitiesSet.has("security_guard"),
      ...(amenitiesSet.has("intercom") ? { intercom: true } : {}),
    },
    imageUrl: photos[0],
    images: photos.length > 0 ? photos : undefined,
  };
}

function applyClientFilters(
  items: Listing[],
  filters: ListingFilterOptions
): Listing[] {
  return items
    .filter((item) => {
      if (filters.searchQuery?.trim()) {
        const q = filters.searchQuery.trim().toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchLocation = item.location.toLowerCase().includes(q);
        if (!matchTitle && !matchLocation) return false;
      }

      if (filters.location?.trim()) {
        const loc = filters.location.trim().toLowerCase();
        if (
          !item.location.toLowerCase().includes(loc) &&
          !item.area.toLowerCase().includes(loc)
        ) {
          return false;
        }
      }

      if (filters.minRent !== undefined && item.rent < filters.minRent) return false;
      if (filters.maxRent !== undefined && item.rent > filters.maxRent) return false;

      if (
        filters.propertyType &&
        filters.propertyType !== "Any" &&
        item.propertyType !== filters.propertyType
      ) {
        return false;
      }

      if (filters.bedrooms && filters.bedrooms !== "Any") {
        if (
          filters.bedrooms === "4+"
            ? item.beds < 4
            : item.beds !== Number(filters.bedrooms)
        ) {
          return false;
        }
      }

      if (filters.bathrooms && filters.bathrooms !== "Any") {
        if (
          filters.bathrooms === "3+"
            ? item.baths < 3
            : item.baths !== Number(filters.bathrooms)
        ) {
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
      if (filters.sortBy === "rent-asc") return a.rent - b.rent;
      if (filters.sortBy === "rent-desc") return b.rent - a.rent;
      return 0;
    });
}

/**
 * Service to handle Listing data retrieval from `/api/v1/listings`.
 * Falls back to `mockListings` when the database is unavailable or unseeded.
 */
class ListingService {
  async getListings(filters: ListingFilterOptions = {}): Promise<Listing[]> {
    try {
      const params = new URLSearchParams();
      if (filters.searchQuery?.trim()) params.set("q", filters.searchQuery.trim());
      if (filters.location?.trim()) params.set("area", filters.location.trim());
      if (filters.propertyType && filters.propertyType !== "Any") {
        params.set("propertyType", filters.propertyType.toLowerCase());
      }
      if (filters.minRent !== undefined) params.set("minRent", String(filters.minRent));
      if (filters.maxRent !== undefined) params.set("maxRent", String(filters.maxRent));
      if (filters.bedrooms && filters.bedrooms !== "Any" && filters.bedrooms !== "4+") {
        params.set("bedrooms", filters.bedrooms);
      }

      const pageSize = 50;
      params.set("limit", String(pageSize));
      params.set("page", "1");

      const firstPage = await apiRequest<{
        listings: ListingWithPhotos[];
        totalCount: number;
      }>(`/api/v1/listings?${params.toString()}`);

      if (Array.isArray(firstPage.listings)) {
        const allServerListings = [...firstPage.listings];
        const totalCount = Number(firstPage.totalCount || allServerListings.length);
        const totalPages = Math.ceil(totalCount / pageSize);

        if (totalPages > 1) {
          const restPages = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) => {
              const pageParams = new URLSearchParams(params);
              pageParams.set("page", String(i + 2));
              return apiRequest<{
                listings: ListingWithPhotos[];
                totalCount: number;
              }>(`/api/v1/listings?${pageParams.toString()}`);
            })
          );
          for (const pageData of restPages) {
            if (Array.isArray(pageData.listings)) {
              allServerListings.push(...pageData.listings);
            }
          }
        }

        const mapped = allServerListings.map(mapServerListingToFrontend);
        return applyClientFilters(mapped, filters);
      }
    } catch {
      // Fallback to mock listings when DB is unavailable
    }

    return applyClientFilters([...mockListings], filters);
  }

  async getListingById(id: string): Promise<Listing | null> {
    try {
      const data = await apiRequest<{ listing: ListingWithPhotos }>(
        `/api/v1/listings/${encodeURIComponent(id)}`
      );
      if (data.listing) {
        return mapServerListingToFrontend(data.listing);
      }
    } catch {
      // Fallback to mock listings when ID is a mock ID or DB is unavailable
    }

    const found = mockListings.find((item) => item.id === id);
    if (!found) return null;

      return {
        ...found,
        description:
          found.description ||
          `Bright, spacious, and well-ventilated ${found.beds}-bedroom ${found.propertyType.toLowerCase()} situated in a calm residential lane in ${found.area}, Dhaka. Includes wide south-facing balconies, generous open drawing-dining area, and clean tiled interior throughout. Close to top schools, supermarkets, clinics, and transit links.`,
        floor: found.floor || "4th Floor (Unit 4B)",
        totalFloors: found.totalFloors || 7,
        facing: found.facing || "South-East",
        balconies: found.balconies || (found.beds >= 3 ? 2 : 1),
        securityDeposit: found.securityDeposit || found.rent * 2,
        serviceCharge: found.serviceCharge || 3500,
        landlordName: found.landlordName || "Mr. Karim Chowdhury",
        landlordPhone: found.landlordPhone || "+880 1711-XXXXXX",
        landlordEmail: found.landlordEmail || "landlord@rentabasa.com",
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

  async createListing(payload: {
    title: string;
    description: string;
    propertyType: "flat" | "room" | "sublet" | "duplex" | "commercial";
    area: string;
    address: string;
    monthlyRentBdt: number;
    depositBdt: number;
    bedrooms: number;
    bathrooms: number;
    sqft?: number | null;
    amenities: string[];
    availableFrom: string;
    photos: Array<{
      imagekitFileId: string;
      url: string;
      thumbnailUrl?: string;
      sortOrder?: number;
    }>;
  }): Promise<Listing> {
    const res = await apiRequest<{ listing: ListingWithPhotos }>(
      "/api/v1/listings",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return mapServerListingToFrontend(res.listing);
  }

  async deleteListing(id: string): Promise<void> {
    await apiRequest(`/api/v1/listings/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }
}

export const listingService = new ListingService();
