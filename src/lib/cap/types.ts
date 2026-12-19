export interface StageTeam {
  id: string
  name: string
  payroll: number
  legal: boolean
  worst: 'floor' | 'cap' | null
  status: string
  color: string | null
  logo: string | null
}
