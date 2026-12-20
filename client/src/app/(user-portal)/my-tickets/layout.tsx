import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Party Tickets | PartyDial',
  description: 'Access your booked QR passes and event tickets on PartyDial.',
  robots: { index: false, follow: false },
};

export default function MyTicketsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
