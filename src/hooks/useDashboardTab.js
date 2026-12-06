'use client';

import { useCallback, useState } from 'react';

export function useDashboardTab(initialTab, fallbackTab) {
  const [activeTab, setActiveTab] = useState(initialTab || fallbackTab);

  const changeTab = useCallback((tabId) => {
    setActiveTab(tabId);
    if (typeof window === 'undefined') return;

    const url = new URL(window.location.href);
    url.searchParams.set('tab', tabId);
    window.history.replaceState(null, '', url);
  }, []);

  return { activeTab, changeTab };
}
