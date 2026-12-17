export type Repair = {
  id: string
  user_id: string
  customer: string
  phone: string
  device: string
  issue: string
  cost: number
  advance: number
  received_date: string
  delivery_date: string
  delivered: boolean
  created_at: string
}

export type Profile = {
  id: string
  name: string
  created_at: string
}

export type RepairFormValues = {
  customer: string
  phone: string
  device: string
  issue: string
  cost: string
  advance: string
  delivery_date: string
}
