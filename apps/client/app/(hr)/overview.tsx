import React, { useState } from 'react';
import { HROverviewContent } from '../../src/components/admin/overview/HROverviewContent';

export default function HROverviewPage() {
  const [isLoading] = useState(false);
  return <HROverviewContent isLoading={isLoading} />;
}
