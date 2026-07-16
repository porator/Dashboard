import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";

interface ChartCardProps {
  title: string;
  description?: string;
  legend?: ReactNode;
  footer?: ReactNode;
  loading?: boolean;
  children: ReactNode;
}

/** Standard chart container (shadcn "Chart / Area Chart" card): header, chart, optional footer. */
export function ChartCard({ title, description, legend, footer, loading, children }: ChartCardProps) {
  return (
    <Card id={`chart-${title.toLowerCase().replace(/\s+/g, "-")}`} className="scroll-mt-6">
      <CardHeader className="flex-row items-start justify-between">
        <div className="flex flex-col gap-1.5">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {legend}
      </CardHeader>
      <CardContent>{loading ? <Skeleton className="h-[220px] w-full" /> : children}</CardContent>
      {!loading && footer && <CardFooter className="flex-col items-start gap-2">{footer}</CardFooter>}
    </Card>
  );
}
