import { TicketCheck } from 'lucide-react';

export function Header() {
  return (
    <header className="p-4 border-b bg-card/80 backdrop-blur-sm sticky top-0 z-20">
      <div className="container mx-auto flex items-center gap-3">
        <TicketCheck className="size-8 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          BadgeCheck
        </h1>
      </div>
    </header>
  );
}
