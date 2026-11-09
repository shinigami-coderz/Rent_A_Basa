import { Navbar, Footer } from '@/components/layout';
import { ListingDetailSkeleton } from '@/components/listings';

/**
 * Listing View Loading Screen (Skeleton)
 * Automatically rendered by Next.js App Router during route streaming and hydration.
 */
export default function ListingDetailLoading() {
  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
      <Navbar authAction="signIn" />

      <main className="max-w-310 w-full mx-auto px-6 sm:px-10 pt-8 pb-24 flex-1">
        <ListingDetailSkeleton />
      </main>

      <Footer />
    </div>
  );
}
