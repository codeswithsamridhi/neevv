import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface AnimatedButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'cherry' | 'beige' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  variant = 'cherry',
  size = 'md',
  className = '',
  children,
  disabled,
  ...props
}) => {
  const variants = {
    cherry:
      'bg-gradient-to-r from-cherry-600 via-cherry-500 to-cherry-600 text-white shadow-cherry border border-cherry-700/40 hover:from-cherry-700 hover:to-cherry-600',
    beige:
      'bg-beige-200 text-ink-900 border border-beige-300 hover:bg-beige-300/70',
    outline:
      'bg-beige-50 text-cherry-700 border-2 border-cherry-600/80 hover:bg-cherry-50',
    ghost:
      'bg-transparent text-ink-700 hover:bg-beige-200/70',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3.5 text-base rounded-2xl',
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: 1.03, y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.96, y: 1 }}
      transition={{ type: 'spring', stiffness: 450, damping: 20 }}
      disabled={disabled}
      className={`group relative overflow-hidden inline-flex items-center justify-center font-semibold tracking-tight transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {/* Animated shine sweep */}
      {!disabled && variant === 'cherry' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg]"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
};
