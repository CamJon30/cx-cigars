import { NextResponse } from 'next/server';
import { getStock } from '@/lib/inventory';
import { products } from '@/lib/products';

export async function GET() {
  const results: Record<string, { status: string }> = {};

  for (const productId of Object.keys(products)) {
    const stockInfo = await getStock(productId);
    results[productId] = { status: stockInfo?.status || 'in-stock' };
  }

  return NextResponse.json(results);
}
