import { createRoot } from 'react-dom/client';
import { LearnMoreWidget } from '../features/learn-more/components/LearnMoreWidget';
import { PrChaptersDrawer } from '../features/pr-chapters/components/PrChaptersDrawer';
import { ensureShadowMount } from './shadow-host';

const mountNode = ensureShadowMount();
createRoot(mountNode).render(
  <>
    <PrChaptersDrawer />
    <LearnMoreWidget />
  </>,
);
