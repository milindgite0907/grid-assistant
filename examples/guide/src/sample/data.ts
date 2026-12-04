export type Ticket = {
  id: string;
  subject: string;
  customer: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  hoursLeft: number;
};

// Demo data only. In your app this is whatever your grid already shows.
export const tickets: Ticket[] = [
  {
    id: 'TCK-1001',
    subject: 'Cannot sign in after password reset',
    customer: 'Contoso',
    priority: 'High',
    hoursLeft: 10,
  },
  {
    id: 'TCK-1002',
    subject: 'Invoice shows duplicate charge',
    customer: 'Fabrikam',
    priority: 'High',
    hoursLeft: -14,
  },
  {
    id: 'TCK-1003',
    subject: 'Export to CSV times out',
    customer: 'Northwind',
    priority: 'Medium',
    hoursLeft: 40,
  },
  {
    id: 'TCK-1004',
    subject: 'API returns 500 on bulk upload',
    customer: 'Contoso',
    priority: 'Critical',
    hoursLeft: -5,
  },
  {
    id: 'TCK-1005',
    subject: 'Request to add SSO for new tenant',
    customer: 'Woodgrove',
    priority: 'Low',
    hoursLeft: 70,
  },
  {
    id: 'TCK-1006',
    subject: 'Dashboard widgets not loading',
    customer: 'Fabrikam',
    priority: 'Medium',
    hoursLeft: 22,
  },
];

export const priorities = ['Critical', 'High', 'Medium', 'Low'] as const;
