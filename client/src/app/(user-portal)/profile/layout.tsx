import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Profile | PartyDial',
  description: 'Manage your PartyDial account, wishlist, and inquiries.',
  robots: { index: false, follow: false },
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
