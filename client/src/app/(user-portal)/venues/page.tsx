import VenuesListingView from '@/shared/components/venues/VenuesListingView';
import { getVerifiedVenuesServer } from '@/shared/lib/server-seo';

export const revalidate = 300;

export default async function VenuesPage() {
  const venues = await getVerifiedVenuesServer();
  return <VenuesListingView initialVenues={venues} />;
}
