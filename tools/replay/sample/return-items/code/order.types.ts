export interface ReturnLine { sku: string; quantity: number }

export interface OrderItem { sku: string; quantity: number; listPriceCents: number; paidPriceCents: number }

export interface Order {
  id: string
  customerId: string
  deliveredAt: Date | null
  items: OrderItem[]
  returns: { lines: ReturnLine[]; refundCents: number }[]
}

export interface OrderRepository {
  findById(id: string): Promise<Order | null>
  save(order: Order): Promise<void>
}
