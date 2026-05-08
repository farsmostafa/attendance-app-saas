import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../src/stores/auth-store';
import { useAdminDataStore } from '../../src/stores/admin-store';
import { OwnerOverviewContent } from '../../src/components/admin/overview/OwnerOverviewContent';
import type { AdminOverviewStats } from '../../src/types/admin-types';

export default function OwnerOverviewPage() {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const { setOverviewStats, setPendingRequestsCount } = useAdminDataStore();

  useEffect(() => {
    const loadStats = async () => {
      setIsLoading(true);
      try {
        const overviewStats: AdminOverviewStats = {
          totalEmployees: 150,
          activeEmployees: 142,
          totalBranches: 5,
          activeBranches: 5,
          todayCheckIns: 138,
          todayCheckOuts: 45,
          pendingRequests: 3,
          recentSessions: 892,
        };
        setStats(overviewStats);
        setOverviewStats(overviewStats);
        setPendingRequestsCount(overviewStats.pendingRequests);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
  }, []);

  return <OwnerOverviewContent stats={stats} isLoading={isLoading} />;
}
