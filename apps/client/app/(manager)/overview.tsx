import React, { useState } from 'react';
import { ManagerOverviewContent } from '../../src/components/admin/overview/ManagerOverviewContent';
import type { AdminOverviewStats } from '../../src/types/admin-types';

export default function ManagerOverviewPage() {
  const [stats] = useState<Partial<AdminOverviewStats>>({
    todayCheckIns: 45,
    todayCheckOuts: 12,
    pendingRequests: 2,
  });
  const [isLoading] = useState(false);
  return <ManagerOverviewContent stats={stats} isLoading={isLoading} />;
}
