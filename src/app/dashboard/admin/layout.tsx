import { EmployeeLayout } from '@/components/layout/employee-layout';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <EmployeeLayout isAdmin>{children}</EmployeeLayout>;
}
