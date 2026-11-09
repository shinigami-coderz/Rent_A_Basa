import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { PlaceCardSkeleton } from "@/components/ui/card-22";

/**
 * Listings Loading Screen (Skeleton)
 * Automatically rendered by Next.js App Router during navigation, streaming, and initial hydration.
 */
export default function ListingsLoading() {
	return (
		<div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
			<Navbar authAction="signIn" />

			<main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-8 pb-24 flex flex-col flex-1">
				{/* Hero Header Skeleton */}
				<div className="mb-8">
					{/* Badge Skeleton */}
					<div className="w-52 h-8 rounded-full bg-[#efeadd] animate-shimmer mb-3" />
					{/* Title Skeleton */}
					<div className="h-12 sm:h-14 w-80 max-w-full rounded-2xl bg-[#efeadd] animate-shimmer mb-3" />
					{/* Subtitle Skeleton */}
					<div className="h-5 w-full max-w-lg rounded-full bg-[#efeadd] animate-shimmer" />
				</div>

				{/* Top Filter Section Skeleton */}
				<section className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-7 shadow-xs mb-8">
					{/* Header Bar */}
					<div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#efeadd]">
						<div className="flex items-center gap-3">
							<div className="w-9 h-9 rounded-full bg-[#efeadd] animate-shimmer" />
							<div>
								<div className="h-5 w-24 rounded-full bg-[#efeadd] animate-shimmer mb-1" />
								<div className="h-3.5 w-48 rounded-full bg-[#efeadd] animate-shimmer" />
							</div>
						</div>
						<div className="w-24 h-8 rounded-full bg-[#efeadd] animate-shimmer" />
					</div>

					{/* Form Controls Skeleton */}
					<div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5 pb-5 border-b border-[#efeadd]">
						{/* Location */}
						<div>
							<div className="h-3.5 w-32 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
							<div className="w-full h-11 rounded-xl bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer" />
						</div>
						{/* Rent Range */}
						<div>
							<div className="h-3.5 w-32 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
							<div className="flex gap-2">
								<div className="w-1/2 h-11 rounded-xl bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer" />
								<div className="w-1/2 h-11 rounded-xl bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer" />
							</div>
						</div>
						{/* Property Types */}
						<div>
							<div className="h-3.5 w-28 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
							<div className="flex flex-wrap gap-1.5">
								{[1, 2, 3, 4].map((i) => (
									<div
										key={i}
										className="w-16 h-8 rounded-full bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer"
									/>
								))}
							</div>
						</div>
					</div>

					{/* Lower Row Skeletons */}
					<div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-5">
						<div className="md:col-span-3">
							<div className="h-3.5 w-20 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
							<div className="flex gap-1.5">
								{[1, 2, 3, 4].map((i) => (
									<div
										key={i}
										className="w-10 h-8 rounded-full bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer"
									/>
								))}
							</div>
						</div>
						<div className="md:col-span-3">
							<div className="h-3.5 w-20 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
							<div className="flex gap-1.5">
								{[1, 2, 3].map((i) => (
									<div
										key={i}
										className="w-10 h-8 rounded-full bg-[#faf8f5] border border-[#e1dbc9] animate-shimmer"
									/>
								))}
							</div>
						</div>
						<div className="md:col-span-6">
							<div className="h-3.5 w-20 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
							<div className="flex flex-wrap gap-3">
								{[1, 2, 3, 4, 5].map((i) => (
									<div
										key={i}
										className="w-20 h-5 rounded-md bg-[#efeadd] animate-shimmer"
									/>
								))}
							</div>
						</div>
					</div>
				</section>

				{/* Search & Sort Controls Skeleton */}
				<section className="flex flex-wrap gap-4 items-center justify-between mb-8">
					<div className="flex items-center gap-2">
						<div className="h-6 w-44 rounded-full bg-[#efeadd] animate-shimmer" />
						<div className="h-5 w-28 rounded-full bg-[#efeadd] animate-shimmer" />
					</div>
					<div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
						<div className="w-full sm:w-[320px] h-[46px] rounded-full bg-white border border-[#e1dbc9] animate-shimmer" />
						<div className="w-36 h-[46px] rounded-full bg-white border border-[#e1dbc9] animate-shimmer" />
					</div>
				</section>

				{/* 3x3 Card Grid Skeleton (9 cards: 3 in a row, 3 in a column) */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6.5">
					{Array.from({ length: 9 }).map((_, idx) => (
						<div key={idx} className="h-full">
							<PlaceCardSkeleton />
						</div>
					))}
				</div>

				{/* Wheel Pagination Skeleton */}
				<div className="mt-14 flex flex-col items-center gap-2">
					<div className="w-64 h-12 rounded-full bg-white border border-[#e1dbc9] animate-shimmer shadow-xs" />
					<div className="w-48 h-3.5 rounded-full bg-[#efeadd] animate-shimmer mt-1" />
				</div>
			</main>

			<Footer />
		</div>
	);
}
