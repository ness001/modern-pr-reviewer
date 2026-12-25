interface StatusBannerProps {
  tone: 'info' | 'error' | 'empty';
  message: string;
}

export function StatusBanner({ tone, message }: StatusBannerProps) {
  return <div className={`mpr-banner mpr-banner-${tone}`}>{message}</div>;
}
