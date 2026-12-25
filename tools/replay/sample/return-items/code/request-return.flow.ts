import type { Order, OrderRepository, ReturnLine } from './order.types'

const DAY_MS = 24 * 60 * 60 * 1000

export class ReturnProcessor {
  constructor(private readonly orders: OrderRepository) {}

  async handle(orderId: string, customerId: string, lines: ReturnLine[]): Promise<boolean> {
    const data = await this.load(orderId, customerId)
    return data ? this.process(data, lines) : false
  }

  private async load(orderId: string, customerId: string): Promise<Order | null> {
    const order = await this.orders.findById(orderId)
    return order?.customerId === customerId ? order : null
  }

  private async process(data: Order, lines: ReturnLine[]): Promise<boolean> {
    if (!this.isValid(data)) return false
    await this.finish(data, lines, this.sum(data, lines))
    return true
  }

  private isValid(data: Order): boolean {
    return data.deliveredAt !== null && this.age(data.deliveredAt) <= 30
  }

  private age(date: Date): number {
    return (Date.now() - date.getTime()) / DAY_MS
  }

  private sum(data: Order, lines: ReturnLine[]): number {
    return lines.reduce((total, line) => total + this.price(data, line.sku) * line.quantity, 0)
  }

  private price(data: Order, sku: string): number {
    return data.items.find((item) => item.sku === sku)?.listPriceCents ?? 0
  }

  private async finish(data: Order, lines: ReturnLine[], refundCents: number): Promise<void> {
    await this.orders.save({ ...data, returns: [...data.returns, { lines, refundCents }] })
  }
}
