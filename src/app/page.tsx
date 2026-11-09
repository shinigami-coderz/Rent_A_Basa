import { redirect } from 'next/navigation';

// Note: The Landing Page is assigned to another developer.
// Route "/" redirects to the Property Listings page.
export default function HomePage() {
  redirect('/listings');
}
