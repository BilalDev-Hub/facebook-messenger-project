interface MessengerLogoProps {
  size?: number;
}

export function MessengerLogo({ size = 44 }: MessengerLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Messenger logo"
    >
      <defs>
        <radialGradient id="messengerGrad" cx="20%" cy="100%" r="110%">
          <stop offset="0%" stopColor="#0099FF" />
          <stop offset="60%" stopColor="#A033FF" />
          <stop offset="93%" stopColor="#FF5280" />
          <stop offset="100%" stopColor="#FF7061" />
        </radialGradient>
      </defs>
      <path
        d="M24 4C12.73 4 4 12.26 4 23.4c0 5.83 2.39 10.87 6.29 14.37.33.29.53.7.54 1.14l.11 3.55c.03 1.13 1.2 1.87 2.23 1.41l3.96-1.75c.34-.15.72-.18 1.07-.08 1.83.5 3.77.77 5.8.77 11.27 0 20-8.26 20-19.4S35.27 4 24 4z"
        fill="url(#messengerGrad)"
      />
      <path
        d="M12.01 29.07l5.87-9.32c.93-1.48 2.94-1.85 4.35-.8l4.68 3.51c.43.32 1.02.32 1.45 0l6.32-4.8c.84-.64 1.94.37 1.38 1.27l-5.87 9.31c-.93 1.48-2.94 1.85-4.35.8l-4.68-3.51a1.2 1.2 0 00-1.45 0l-6.32 4.8c-.84.64-1.94-.36-1.38-1.26z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
