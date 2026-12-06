import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";

export function NotFoundPage() {
  return (
    <div className="flex h-full items-center justify-center p-8">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The page you're looking for doesn't exist in this workspace."
        action={
          <Button asChild size="sm">
            <Link to="/home">Back to Home</Link>
          </Button>
        }
        className="max-w-md"
      />
    </div>
  );
}
