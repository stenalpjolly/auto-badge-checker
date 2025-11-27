import { Badge } from '@/components/ui/badge';
import type { Guest } from '@/lib/guests';

type GuestStatusBadgeProps = {
  status: Guest['status'];
};

export function GuestStatusBadge({ status }: GuestStatusBadgeProps) {
  if (status === 'Arrived') {
    return <Badge className="border-transparent bg-success text-success-foreground hover:bg-success/80">Arrived</Badge>
  }
  return <Badge variant="secondary">Pending</Badge>
}
