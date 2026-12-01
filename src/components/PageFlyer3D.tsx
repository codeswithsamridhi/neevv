import React from 'react';
import { motion } from 'framer-motion';

interface PageFlyer3DProps {
  children: React.ReactNode;
  flyerKey: string;
  className?: string;
}

/**
 * 3D Page Flyer transition wrapper: gives every milestone card and phase view
 * a kinetic 3D brochure/flyer swing-in along perspective Z and Y axes.
 */
export const PageFlyer3D: React.FC<PageFlyer3DProps> = ({
  children,
  flyerKey,
  className = '',
}) => {
  return (
    <div className="perspective-flyer w-full">
      <motion.div
        key={flyerKey}
        initial={{
          opacity: 0,
          rotateX: 11,
          rotateY: -9,
          y: 34,
          scale: 0.94,
        }}
        animate={{
          opacity: 1,
          rotateX: 0,
          rotateY: 0,
          y: 0,
          scale: 1,
        }}
        exit={{
          opacity: 0,
          rotateX: -10,
          rotateY: 9,
          y: -24,
          scale: 0.95,
        }}
        transition={{
          type: 'spring',
          stiffness: 220,
          damping: 24,
          mass: 0.9,
        }}
        className={`preserve-3d ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
};
