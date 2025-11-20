"use client";

import { useState, useMemo, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PortalNavigationSidebar } from "@/lib/mukuruImports";
import {
  ProductIcon,
  UserIcon,
  PartnerIcon,
  DocumentIcon,
  SettingsIcon,
  HelpIcon,
} from "@/lib/mukuruImports";
import { useSidebar } from "../contexts/SidebarContext";

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { condensed, setCondensed } = useSidebar();
  const [activeItemId, setActiveItemId] = useState("dashboard");

  // Update activeItemId based on pathname
  useEffect(() => {
    if (pathname === "/dashboard") {
      setActiveItemId("dashboard");
    } else if (pathname?.startsWith("/partner")) {
      setActiveItemId("partner-management");
    } else if (pathname?.startsWith("/user")) {
      setActiveItemId("user-management");
    } else if (pathname?.startsWith("/reports")) {
      setActiveItemId("reports");
    } else if (pathname?.startsWith("/settings")) {
      setActiveItemId("settings");
    }
  }, [pathname]);

  const navigationItems = useMemo(() => [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <ProductIcon width="20" height="20" />,
      onClick: () => {
        setActiveItemId("dashboard");
        router.push("/dashboard");
      },
    },
    {
      id: "partner-management",
      label: "Partner Management",
      icon: <PartnerIcon width="20" height="20" />,
      onClick: () => {
        setActiveItemId("partner-management");
        router.push("/partner");
      },
      subItems: [
        {
          id: "partner-list",
          label: "Partners",
          onClick: () => {
            setActiveItemId("partner-management");
            router.push("/partner-management/partners");
          },
        },
        {
          id: "integrations",
          label: "Integrations",
          onClick: () => {
            setActiveItemId("partner-management");
            router.push("/partner-management/integrations");
          },
        },
      ],
    },
    {
      id: "user-management",
      label: "User Management",
      icon: <UserIcon width="20" height="20" />,
      onClick: () => {
        setActiveItemId("user-management");
        router.push("/user");
      },
      subItems: [
        {
          id: "users",
          label: "Users",
          onClick: () => {
            setActiveItemId("user-management");
            router.push("/user-management/users");
          },
        },
        {
          id: "roles",
          label: "Roles",
          onClick: () => {
            setActiveItemId("user-management");
            router.push("/user-management/roles");
          },
        },
      ],
    },
    {
      id: "reports",
      label: "Reports",
      icon: <DocumentIcon width="20" height="20" />,
      onClick: () => {
        setActiveItemId("reports");
        router.push("/reports");
      },
    },
    {
      id: "settings",
      label: "Settings",
      icon: <SettingsIcon width="20" height="20" />,
      onClick: () => {
        setActiveItemId("settings");
        router.push("/settings");
      },
    },
  ], [router]);

  const helpCentreItem = {
    id: "help-centre",
    label: "Help Centre",
    icon: <HelpIcon width="20" height="20" />,
    onClick: () => {
      console.log("Help Centre");
      // Add help centre navigation if needed
    },
  };

  return (
    <PortalNavigationSidebar
      navigationItems={navigationItems}
      helpCentreItem={helpCentreItem}
      {...({ activeItemId } as any)}
      condensed={condensed}
      onToggleCollapse={setCondensed}
      onLogoClick={() => {
        setActiveItemId("dashboard");
        router.push("/dashboard");
      }}
      expandedWidth="280px"
      condensedWidth="72px"
    />
  );
}
