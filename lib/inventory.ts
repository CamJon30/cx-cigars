import { supabaseAdmin } from './supabase';

export type StockStatus = 'in-stock' | 'low-stock' | 'sold-out';

export async function getStock(
  productId: string
): Promise<{ stock: number; status: StockStatus } | null> {
  const { data, error } = await supabaseAdmin
    .from('inventory')
    .select('stock, low_stock_threshold')
    .eq('product_id', productId)
    .single();

  if (error || !data) return null;

  const status: StockStatus =
    data.stock <= 0
      ? 'sold-out'
      : data.stock <= data.low_stock_threshold
      ? 'low-stock'
      : 'in-stock';

  return { stock: data.stock, status };
}

export async function decrementStock(productId: string): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('inventory')
    .select('stock')
    .eq('product_id', productId)
    .single();

  if (error || !data) return;

  const newStock = Math.max(0, data.stock - 1);

  await supabaseAdmin
    .from('inventory')
    .update({ stock: newStock })
    .eq('product_id', productId);
}
