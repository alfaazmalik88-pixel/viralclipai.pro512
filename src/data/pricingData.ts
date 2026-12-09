export interface PricingTier {
  id: 'free' | 'starter' | 'creator' | 'pro' | 'agency';
  name: string;
  price: string;
  numericPrice: number;
  period: string;
  badge?: string;
  popular?: boolean;
  clipsCredit: string;
  creditNote?: string;
  totalExport: string;
  supports4K?: boolean;
  features: string[];
  ctaText: string;
  paymentLink?: string;
}

export const PRICING_INR: PricingTier[] = [
  {
    id: 'free',
    name: 'Free Trial',
    price: '₹0',
    numericPrice: 0,
    period: 'one-time',
    badge: 'One-Time',
    clipsCredit: '5 Free Mins',
    totalExport: '5 Mins One-Time Welcome Trial • Zero Watermark',
    features: [
      '5 Mins One-Time Trial',
      '1080p Full HD Video',
      'Zero Watermark Guaranteed',
      'Alex Hormozi Captions',
      'Part 1, Part 2 Series Tags'
    ],
    ctaText: 'Current Plan'
  },
  {
    id: 'starter',
    name: 'Starter Pack',
    price: '₹49',
    numericPrice: 49,
    period: 'one-time',
    clipsCredit: '30 Mins',
    totalExport: '30 Mins Video Processing',
    features: [
      '30 Mins Processing',
      '1080p Full HD • Zero Watermark',
      'Part 1, Part 2 Series Tags',
      'Credits Never Expire'
    ],
    ctaText: 'Pay ₹49 INR'
  },
  {
    id: 'creator',
    name: 'Creator Pack',
    price: '₹99',
    numericPrice: 99,
    period: 'one-time',
    popular: true,
    badge: 'Popular',
    clipsCredit: '60 Mins',
    totalExport: '60 Mins Video Processing',
    features: [
      '60 Mins Processing',
      '1080p Full HD • Zero Watermark',
      'Fast Cloud Processing',
      'Multi-Platform Formats'
    ],
    ctaText: 'Pay ₹99 INR'
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    price: '₹199',
    numericPrice: 199,
    period: 'one-time',
    badge: '4K Upload',
    supports4K: true,
    clipsCredit: '160m (1080p) / 50m (4K)',
    totalExport: '160 Mins 1080p OR 50 Mins 4K',
    features: [
      '4K Video Upload Support',
      '160 Mins 1080p / 50 Mins 4K',
      '1080p Full HD • Zero Watermark',
      'VIP High-Speed Render',
      'Commercial License'
    ],
    ctaText: 'Pay ₹199 INR'
  },
  {
    id: 'agency',
    name: 'Agency Pack',
    price: '₹499',
    numericPrice: 499,
    period: 'one-time',
    badge: '4K Upload • Agency',
    supports4K: true,
    clipsCredit: '500 Mins',
    totalExport: '500 Mins Video Processing',
    features: [
      '500 Mins Processing',
      '4K Video Upload Enabled',
      '1080p Full HD • Zero Watermark',
      'VIP Priority Pipeline'
    ],
    ctaText: 'Pay ₹499 INR'
  }
];

export const isPlan4KSupported = (planId?: string): boolean => {
  if (!planId) return false;
  return planId === 'pro' || planId === 'agency';
};

export const PRICING_USD: PricingTier[] = [
  {
    id: 'free',
    name: 'Free Trial',
    price: '$0',
    numericPrice: 0,
    period: 'one-time',
    badge: 'One-Time',
    clipsCredit: '5 Free Mins',
    totalExport: '5 Mins One-Time Welcome Trial • Zero Watermark',
    features: [
      '5 Mins One-Time Trial',
      '1080p Full HD Video',
      'Zero Watermark Guaranteed',
      'Alex Hormozi Captions',
      'Part 1, Part 2 Series Tags'
    ],
    ctaText: 'Current Plan'
  },
  {
    id: 'starter',
    name: 'Starter Plan',
    price: '$4.99',
    numericPrice: 4.99,
    period: 'month',
    clipsCredit: '60 Minutes / month',
    creditNote: 'Resets monthly',
    totalExport: '60 Minutes / month (Resets monthly)',
    features: [
      '60 Minutes Video Processing / month',
      '1080p Full HD Export',
      'Zero Watermark Guaranteed',
      'Part 1, Part 2 Series Tags',
      'Standard Cloud Render'
    ],
    ctaText: 'Subscribe Now'
  },
  {
    id: 'creator',
    name: 'Creator Plan',
    price: '$8.99',
    numericPrice: 8.99,
    period: 'month',
    popular: true,
    badge: 'POPULAR',
    clipsCredit: '180 Minutes / month',
    creditNote: 'Resets monthly',
    totalExport: '180 Minutes / month (Resets monthly)',
    features: [
      '180 Minutes Video Processing / month',
      '1080p Full HD Export',
      'Zero Watermark Guaranteed',
      'Fast Cloud Processing',
      'Multi-Platform Formats (Shorts, Reels, TikTok)'
    ],
    ctaText: 'Subscribe Now'
  },
  {
    id: 'pro',
    name: 'Pro Plan',
    price: '$14.99',
    numericPrice: 14.99,
    period: 'month',
    badge: 'BEST VALUE',
    supports4K: true,
    clipsCredit: '450 Minutes / month',
    creditNote: 'Resets monthly',
    totalExport: '450 Minutes / month (Resets monthly)',
    features: [
      '450 Minutes Video Processing / month',
      '4K Video Upload Support',
      '1080p Full HD Export',
      'Zero Watermark Guaranteed',
      'VIP High-Speed Render',
      'Commercial License'
    ],
    ctaText: 'Subscribe Now'
  },
  {
    id: 'agency',
    name: 'Agency Plan',
    price: '$29.99',
    numericPrice: 29.99,
    period: 'month',
    supports4K: true,
    clipsCredit: '1,000 Minutes / month',
    creditNote: 'Resets monthly',
    totalExport: '1,000 Minutes / month (Resets monthly)',
    features: [
      '1,000 Minutes Video Processing / month',
      '4K Video Upload Enabled',
      '1080p Full HD Export',
      'Zero Watermark Guaranteed',
      'VIP Priority Pipeline',
      'Commercial License'
    ],
    ctaText: 'Subscribe Now'
  }
];

export const getPlanDetails = (planId: string, currency: 'INR' | 'USD' = 'INR'): PricingTier | undefined => {
  const list = currency === 'INR' ? PRICING_INR : PRICING_USD;
  return list.find(p => p.id === planId);
};
