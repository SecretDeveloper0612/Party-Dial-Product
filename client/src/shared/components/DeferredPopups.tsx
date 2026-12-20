'use client';

import dynamic from 'next/dynamic';

const PopupInquiry = dynamic(() => import('@/shared/components/PopupInquiry'), {
  ssr: false,
  loading: () => null,
});

const ComingSoonPopup = dynamic(() => import('@/shared/components/ComingSoonPopup'), {
  ssr: false,
  loading: () => null,
});

export default function DeferredPopups() {
  return (
    <>
      <PopupInquiry />
      <ComingSoonPopup />
    </>
  );
}
