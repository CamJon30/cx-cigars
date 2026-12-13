export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  displayPrice: string;
  image?: string;
  // true = when stock hits 0, show "pre-order" instead of "sold out" (automatic, based on the inventory table)
  isPreorder?: boolean;
  preorderNote?: string;
}
 
export const products: Record<string, Product> = {
  'cx-signature-lighter': {
    id: 'cx-signature-lighter',
    name: 'Christian Xavier Signature Lighter',
    description:
      'Premium torch lighter with the Christian Xavier emblem. Built for reliability and style.',
    price: 3599,
    displayPrice: '$35.99',
    image: 'https://christianxaviercigars.com/images/cx-signature-lighter.jpg',
    isPreorder: true,
    preorderNote: 'Product is ready for Pre-order!!',
  },
  'cx-matte-green-lighter': {
    id: 'cx-matte-green-lighter',
    name: 'Christian Xavier Matte Green Lighter',
    description: 'Sleek matte finish with precision flame control. A statement piece for your collection.',
    price: 3599, // $35.99
    displayPrice: '$35.99',
    image: 'https://christianxaviercigars.com/images/cx-matte-green-lighter.png',
    isPreorder: true,
    preorderNote: 'Product is ready for Pre-order!!',
  },
 /* 'cx-gold-edition-lighter': {
    id: 'cx-gold-edition-lighter',
    name: 'CX Gold Edition Lighter',
    description: 'Limited edition gold-accented lighter. Elegance meets function for the true connoisseur.',
    price: 4000, // $40.00
    displayPrice: '$40',
  },*/
};
