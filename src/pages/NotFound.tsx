import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { VaultMark } from "@/components/brand/VaultMark";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-sm">
        <VaultMark className="h-12 w-12" />
        <h1 className="mt-8 text-[1.75rem] font-semibold tracking-[-0.02em]">There’s nothing at this address</h1>
        <p className="mt-2 text-muted-foreground">
          <span className="secret break-all text-foreground">{location.pathname}</span> doesn’t exist. Your vault is still where you left it.
        </p>
        <Button asChild className="mt-8">
          <Link to="/">Go to your vault</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
