"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ServicesMenu, ProfileMenu, Typography, IconWrapper } from "@/lib/mukuruImports";
import { Box, HStack, VStack, Flex, Button } from "@chakra-ui/react";
import { FiArrowLeft, FiSettings, FiChevronDown } from "react-icons/fi";
import { useSidebar } from "../contexts/SidebarContext";

export default function PortalHeader() {
  const router = useRouter();
  const { data: session } = useSession();
  const { condensed, setCondensed } = useSidebar();
  const userName = session?.user?.name || "Admin";
  const userEmail = session?.user?.email || "admin@mukuru.com";
  
  // Extract first name for greeting (lowercase as shown in screenshot)
  const firstName = userName.split(" ")[0]?.toLowerCase() || "admin";
  
  // Calculate left offset based on sidebar state
  const sidebarWidth = condensed ? "72px" : "280px";


  // Admin Portal services - matching screenshot
  const adminPortalServices = [
    {
      id: 0,
      label: "Admin Portal",
      link: "/dashboard",
      icon: <IconWrapper><FiSettings size={20} /></IconWrapper>,
      description: "Manage users, applications, and system settings",
      onClick: () => router.push("/dashboard")
    }
  ];

  // Partner/Services dropdown - matching screenshot (no JD avatar)
  const partnerServices = [
    {
      id: 0,
      label: "Woolworths Services",
      link: "#",
      icon: <Box w="24px" h="24px" display="none" />, // Hidden icon to satisfy requirement
      description: "Woolworths partner services",
      onClick: () => {}
    }
  ];

  return (
    <Box
      position="fixed"
      top="0"
      left={sidebarWidth}
      right="0"
      height="90px"
      bg="white"
      borderBottom="1px solid"
      borderColor="gray.200"
      zIndex="999"
      px="6"
      py="4"
      transition="left 0.3s ease"
      boxShadow="sm"
      className="portal-header"
    >
      <Flex justify="space-between" align="center" width="full" height="full">
        {/* Left side: Collapse button and Services menus */}
        <HStack gap="4" align="center">
          {/* Collapse/Expand sidebar button - circular with arrow */}
          <Button
            variant="ghost"
            onClick={() => setCondensed(!condensed)}
            p="2"
            borderRadius="full"
            minW="auto"
            h="auto"
            _hover={{ bg: "gray.100" }}
            aria-label="Toggle sidebar"
          >
            <IconWrapper>
              <FiArrowLeft size={20} />
            </IconWrapper>
          </Button>

          {/* Admin Portal Services Menu */}
          <ServicesMenu
            services={adminPortalServices}
            activeId={0}
            label="Admin Portal"
            startIcon={<IconWrapper><FiSettings size={20} /></IconWrapper>}
            endIcon={<FiChevronDown size={16} />}
          />

          {/* Partner Services Menu - no icon shown */}
          <ServicesMenu
            services={partnerServices}
            activeId={0}
            label="Woolworths Services"
            endIcon={<FiChevronDown size={16} />}
          />
        </HStack>

        {/* Right side: Services menu and Profile Menu */}
        <HStack gap="4" align="center">
          {/* Profile Menu - ProfileMenu automatically generates avatar from user prop */}
          <ProfileMenu
            user={userName}
            menuItems={[
              {
                id: 0,
                label: userEmail,
                value: "email",
              },
              {
                id: 1,
                label: "My Profile",
                value: "profile",
                onSelect: () => router.push("/profile")
              },
              {
                id: 2,
                label: "Settings",
                value: "settings",
                onSelect: () => router.push("/settings")
              },
              {
                id: 3,
                label: "Log Out",
                value: "logout",
                onSelect: () => router.push("/api/auth/logout")
              }
            ]}
          />
        </HStack>
      </Flex>
    </Box>
  );
}

