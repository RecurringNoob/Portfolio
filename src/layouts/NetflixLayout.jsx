import { Suspense } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import PageSkeleton from '../components/PageSkeleton.jsx';

// Wraps every Netflix-side route. Lives in its own lazy chunk together with Framer
// Motion, so the CV home page (the landing page) does not pay for either.
//  - MotionConfig: respects the OS "reduce motion" setting for all Framer animations.
//  - AnimatePresence: short cross-fade between pages (opacity only, so `position: fixed`
//    children such as the navbar are never affected by a transformed ancestor).
//  - Suspense: shows a skeleton while a page's own chunk is loading.
export default function NetflixLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
        </motion.main>
      </AnimatePresence>
    </MotionConfig>
  );
}
