import React from 'react';
import { cva } from 'class-variance-authority';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
// Adapted shadcn/ui button, native button only
const variants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:ring-2 disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-violet-200 text-zinc-950 hover:bg-violet-100 h-10 px-4',
        outline: 'border border-white/15 hover:bg-white/10 h-9 px-3',
        ghost: 'size-9 hover:bg-white/10',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
);
export function Button({ className, variant, ...props }) {
  return <button className={twMerge(clsx(variants({ variant }), className))} {...props} />;
}
