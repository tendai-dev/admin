"use client";

import { Suspense } from "react";
import { ChakraProvider } from "@chakra-ui/react";
import { SessionProvider } from "next-auth/react";
import { MukuruComponentProvider } from "@mukuru/mukuru-react-components";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { SentryInit } from "./sentry-init";
import { SidebarProvider } from "../contexts/SidebarContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <SessionProvider>
        <Suspense fallback={null}>
          <SentryInit />
        </Suspense>
        <MukuruComponentProvider>
          <SidebarProvider>
            {children}
          </SidebarProvider>
        </MukuruComponentProvider>
      </SessionProvider>
    </ErrorBoundary>
  );
}
