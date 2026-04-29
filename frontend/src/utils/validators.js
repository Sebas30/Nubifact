/**
 * Validate stock availability for all items that are linked to inventory products.
 * Returns an error object { name, available_stock } for the first item that exceeds stock,
 * or null if all items pass validation.
 */
export function validateStock(items) {
  for (const item of items) {
    if (item.product_id && item.available_stock !== null && item.available_stock !== undefined) {
      if (parseFloat(item.quantity) > item.available_stock) {
        return { name: item.name, available_stock: item.available_stock }
      }
    }
  }
  return null
}

/**
 * Fetch fresh stock data from the products API and update items in-place.
 * Used when loading draft documents to ensure stock info is current.
 */
export async function refreshItemsStock(items, api) {
  const productIds = items.filter(i => i.product_id).map(i => i.product_id)
  if (productIds.length === 0) return items

  try {
    const res = await api.get('/api/products/')
    const allProducts = res.data || []
    items.forEach(item => {
      if (item.product_id) {
        const prod = allProducts.find(p => p.id === item.product_id)
        if (prod) {
          item.available_stock = prod.is_service ? null : prod.stock
        }
      }
    })
  } catch {
    // Use whatever available_stock came from the draft
  }

  return items
}
