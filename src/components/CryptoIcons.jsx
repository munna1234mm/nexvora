import React from 'react';

export function BnbLogo({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <circle cx="16" cy="16" r="16" fill="#F3BA2F" />
      <path
        d="M12.116 14.404L16 10.52l3.886 3.886 2.26-2.26L16 6l-6.144 6.144 2.26 2.26zM6 16l2.26-2.26L10.52 16l-2.26 2.26L6 16zm6.116 1.596L16 21.48l3.886-3.886 2.26 2.259L16 26l-6.144-6.144-.003-.003 2.263-2.257zM21.48 16l2.26-2.26L26 16l-2.26 2.26L21.48 16zm-3.188-.002h.002V16L16 18.294l-2.291-2.29-.004-.004.004-.003.401-.402.195-.195L16 13.706l2.293 2.293z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function TronLogo({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <circle cx="16" cy="16" r="16" fill="#EF0027" />
      <path
        d="M7.5 8.6L15.1 25.4L25.2 12.6L21.5 9.1L7.5 8.6ZM19.9 10.5L22.8 12.9L16.8 14.1L19.9 10.5ZM10.4 10.3L18.1 10.9L15.2 14.3L10.4 10.3ZM15.5 15.8L22.2 14.5L15.8 22.8L15.5 15.8ZM14.3 15.7L14.6 22.4L9.7 11.7L14.3 15.7Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function EthLogo({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <circle cx="16" cy="16" r="16" fill="#627EEA" />
      <path d="M16.498 6v7.392l6.248 2.792L16.498 6z" fill="#FFFFFF" fillOpacity="0.65" />
      <path d="M16.498 6L10.25 16.184l6.248-2.792V6z" fill="#FFFFFF" />
      <path d="M16.498 21.14v5.025l6.252-8.651-6.252 3.626z" fill="#FFFFFF" fillOpacity="0.65" />
      <path d="M16.498 26.165v-5.026L10.25 17.514l6.248 8.651z" fill="#FFFFFF" />
      <path d="M16.498 19.978l6.248-3.794-6.248-2.791v6.585z" fill="#FFFFFF" fillOpacity="0.25" />
      <path d="M10.25 16.184l6.248 3.794v-6.585l-6.248 2.791z" fill="#FFFFFF" fillOpacity="0.65" />
    </svg>
  );
}

export function UsdtLogo({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <circle cx="16" cy="16" r="16" fill="#26A17B" />
      <path
        d="M17.922 17.383v-.002c-.11.008-.677.042-1.942.042-1.01 0-1.721-.03-1.971-.042v.003c-3.888-.171-6.79-.848-6.79-1.658 0-.809 2.902-1.486 6.79-1.66v2.644c.254.018.982.061 1.988.061 1.207 0 1.812-.05 1.925-.06v-2.643c3.88.173 6.775.85 6.775 1.658 0 .81-2.895 1.485-6.775 1.657m0-3.59v-2.366h5.414V7.819H8.595v3.608h5.414v2.365c-4.4.202-7.709 1.074-7.709 2.118 0 1.044 3.309 1.915 7.709 2.118v7.582h3.913v-7.584c4.393-.202 7.694-1.073 7.694-2.116 0-1.043-3.301-1.914-7.694-2.117"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function NetworkIcon({ network, className = 'h-7 w-7' }) {
  if (network === 'BINANCE_PAY' || network === 'BEP20')
    return <BnbLogo className={className} />;
  if (network === 'TRC20') return <TronLogo className={className} />;
  if (network === 'ERC20') return <EthLogo className={className} />;
  return <UsdtLogo className={className} />;
}
