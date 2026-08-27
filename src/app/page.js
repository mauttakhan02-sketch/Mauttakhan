'use client';

import { useState, useEffect } from 'react';
import WeddingInvitation from '../components/WeddingInvitation';
import { LanguageProvider } from '../hooks/useLanguage';

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <LanguageProvider>
      <WeddingInvitation />
    </LanguageProvider>
  );
}
