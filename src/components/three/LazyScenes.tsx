import { lazy } from 'react';

/**
 * Isolated lazy imports so non-3D routes (Cart, Checkout, Auth, Orders, Legal, Admin)
 * NEVER download `three`, `@react-three/fiber`, or `@react-three/drei`.
 */
export const LazyHeroScene3D = lazy(() => import('./HeroScene3D'));
export const LazyProductViewer3D = lazy(() => import('./ProductViewer3D'));
