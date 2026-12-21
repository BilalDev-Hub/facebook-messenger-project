import { getAvatarColor, getInitials } from '../../utils/format';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-4 w-4 text-[8px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 text-2xl',
};

const DOT_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-1.5 w-1.5 border',
  sm: 'h-2 w-2 border',
  md: 'h-3 w-3 border-2',
  lg: 'h-3.5 w-3.5 border-2',
  xl: 'h-4.5 w-4.5 border-2',
};

export function Avatar({ name, src, size = 'md', isOnline = false, className = '' }: AvatarProps) {
  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${SIZE_CLASSES[size]} rounded-full object-cover bg-slate-200 dark:bg-slate-700`}
        />
      ) : (
        <div
          className={`${SIZE_CLASSES[size]} ${getAvatarColor(name)} flex items-center justify-center rounded-full font-semibold text-white select-none`}
        >
          {getInitials(name)}
        </div>
      )}
      {isOnline && (
        <span
          className={`${DOT_CLASSES[size]} absolute right-0 bottom-0 rounded-full border-white bg-emerald-500 dark:border-[#242526]`}
          aria-label="Active now"
        />
      )}
    </div>
  );
}
