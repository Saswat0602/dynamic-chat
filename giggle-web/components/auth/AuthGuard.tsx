"use client";
import { useSelector } from "react-redux";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { RootState } from "@/redux/store";

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isAuthenticated && (pathname === "/auth" || pathname === "/")) {
      router.replace("/chat");
    }
  }, [isAuthenticated, pathname, router]);

  return <>{children}</>;
};

export default AuthGuard; 