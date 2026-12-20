import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Reset Password | PartyDial',
  description: 'Set a new password for your PartyDial account.',
  robots: { index: false, follow: false },
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
