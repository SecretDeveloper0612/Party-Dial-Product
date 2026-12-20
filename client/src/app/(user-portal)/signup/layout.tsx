import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up | PartyDial',
  description: 'Create your PartyDial account.',
  robots: { index: false, follow: false },
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
