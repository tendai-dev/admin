"use client";

import {
  Box,
  Container,
  VStack,
  HStack,
  Separator,
  Spinner,
  Flex,
} from "@chakra-ui/react";
import { Typography, Button, Tag, Card, IconWrapper } from "@/lib/mukuruImports";
import { Avatar, AvatarImage, AvatarFallback } from "@chakra-ui/react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FiUser,
  FiMail,
  FiCalendar,
  FiShield,
  FiLogOut,
  FiArrowLeft,
  FiEdit,
  FiKey,
} from "react-icons/fi";
import Link from "next/link";
import AdminSidebar from "../../components/AdminSidebar";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      
      // Call logout API to clear Redis session
      await fetch("/api/auth/logout", {
        method: "POST",
      });

      // Sign out from NextAuth
      await signOut({
        callbackUrl: "/",
        redirect: true,
      });
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoggingOut(false);
    }
  };

  if (status === "loading") {
    return (
      <Box
        display="flex"
        alignItems="center"
        justifyContent="center"
        minH="100vh"
      >
        <Spinner size="xl" color="orange.500" />
      </Box>
    );
  }

  if (status === "unauthenticated") {
    router.push("/");
    return null;
  }

  const user = session?.user;
  const userName = user?.name || "User";
  const userEmail = user?.email || "";
  const userImage = user?.image || null;

  // Format name
  const formatUserName = (name: string): string => {
    if (!name || name === "User") return "User";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1]}`;
  };
  const displayName = formatUserName(userName);

  // Get initials for avatar
  const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  return (
    <Flex minH="100vh" bg="gray.50">
      {/* Left Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <Box flex="1" ml="240px">
        <Box p="6" bg="gray.50">
          <Container maxW="4xl">
            {/* Header */}
            <HStack mb="6" gap="4">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  <IconWrapper><FiArrowLeft size={16} /></IconWrapper>
                  Back to Dashboard
                </Button>
              </Link>
            </HStack>

        {/* Profile Card */}
        <Card mb="6">
          <Box p="6" borderBottom="1px" borderColor="gray.200">
            <HStack justify="space-between">
              <Typography fontSize="2xl" fontWeight="bold" color="gray.800">
                Profile Management
              </Typography>
              <Tag variant="warning">
                Administrator
              </Tag>
            </HStack>
          </Box>
          <Box p="6">
            <VStack gap="6" align="stretch">
              {/* Profile Picture and Basic Info */}
              <HStack gap="6" p="6" bg="gray.50" borderRadius="lg">
                {userImage ? (
                  <Avatar.Root size="xl">
                    <AvatarImage src={userImage} alt={displayName} />
                    <AvatarFallback>{getInitials(userName)}</AvatarFallback>
                  </Avatar.Root>
                ) : (
                  <Avatar.Root size="xl" bg="orange.500" color="white">
                    <AvatarFallback>
                      <IconWrapper><FiUser size={32} /></IconWrapper>
                    </AvatarFallback>
                  </Avatar.Root>
                )}
                <VStack align="start" gap="2" flex="1">
                  <Typography fontSize="xl" fontWeight="bold" color="gray.800">
                    {displayName}
                  </Typography>
                  <Typography fontSize="sm" color="gray.600">
                    {userEmail}
                  </Typography>
                  <Typography fontSize="xs" color="gray.500">
                    Profile picture is managed by Azure AD
                  </Typography>
                </VStack>
              </HStack>

              <Separator />

              {/* User Information */}
              <VStack align="stretch" gap="4">
                <Typography fontSize="lg" fontWeight="semibold" color="gray.700">
                  Account Information
                </Typography>

                <Box p="4" bg="white" borderRadius="md" border="1px" borderColor="gray.200">
                  <VStack align="stretch" gap="4">
                    <HStack justify="space-between">
                      <HStack gap="3">
                        <IconWrapper><FiUser size={16} color="#718096" /></IconWrapper>
                        <Typography fontSize="sm" color="gray.600">
                          Full Name
                        </Typography>
                      </HStack>
                      <Typography fontSize="sm" fontWeight="medium" color="gray.800">
                        {userName}
                      </Typography>
                    </HStack>

                    <Separator />

                    <HStack justify="space-between">
                      <HStack gap="3">
                        <IconWrapper><FiMail size={16} color="#718096" /></IconWrapper>
                        <Typography fontSize="sm" color="gray.600">
                          Email Address
                        </Typography>
                      </HStack>
                      <Typography fontSize="sm" fontWeight="medium" color="gray.800">
                        {userEmail}
                      </Typography>
                    </HStack>

                    <Separator />

                    <HStack justify="space-between">
                      <HStack gap="3">
                        <IconWrapper><FiShield size={16} color="#718096" /></IconWrapper>
                        <Typography fontSize="sm" color="gray.600">
                          Role
                        </Typography>
                      </HStack>
                      <Tag variant="warning">
                        Administrator
                      </Tag>
                    </HStack>

                    <Separator />

                    <HStack justify="space-between">
                      <HStack gap="3">
                        <IconWrapper><FiKey size={16} color="#718096" /></IconWrapper>
                        <Typography fontSize="sm" color="gray.600">
                          Authentication
                        </Typography>
                      </HStack>
                      <Typography fontSize="sm" fontWeight="medium" color="gray.800">
                        Azure AD (Single Sign-On)
                      </Typography>
                    </HStack>
                  </VStack>
                </Box>
              </VStack>

              <Separator />

              {/* Security Information */}
              <VStack align="stretch" gap="4">
                <Typography fontSize="lg" fontWeight="semibold" color="gray.700">
                  Security & Privacy
                </Typography>

                <Box p="4" bg="blue.50" borderRadius="md" border="1px" borderColor="blue.200">
                  <VStack align="start" gap="2">
                    <HStack gap="2">
                      <IconWrapper><FiShield size={16} color="#3182CE" /></IconWrapper>
                      <Typography fontSize="sm" fontWeight="semibold" color="blue.800">
                        Secure Authentication
                      </Typography>
                    </HStack>
                    <Typography fontSize="xs" color="blue.700" pl="6">
                      Your account is secured through Azure AD Single Sign-On. 
                      All authentication tokens are stored securely server-side and never exposed to the browser.
                    </Typography>
                  </VStack>
                </Box>
              </VStack>

              <Separator />

              {/* Actions */}
              <VStack align="stretch" gap="3">
                <Typography fontSize="lg" fontWeight="semibold" color="gray.700">
                  Actions
                </Typography>

                <Button
                  variant="secondary"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  size="md"
                >
                  {!isLoggingOut && <IconWrapper><FiLogOut size={16} /></IconWrapper>}
                  {isLoggingOut ? "Logging out..." : "Sign Out"}
                </Button>

                <Typography fontSize="xs" color="gray.500" textAlign="center">
                  Signing out will end your session and clear all authentication tokens.
                </Typography>
              </VStack>
            </VStack>
          </Box>
        </Card>

        {/* Additional Information */}
        <Card>
          <Box p="6" borderBottom="1px" borderColor="gray.200">
            <Typography fontSize="lg" fontWeight="semibold" color="gray.800">
              Need Help?
            </Typography>
          </Box>
          <Box p="6">
            <VStack align="stretch" gap="3">
              <Typography fontSize="sm" color="gray.600">
                For profile updates, password changes, or account management, please contact your Azure AD administrator.
              </Typography>
              <Typography fontSize="sm" color="gray.600">
                Profile information is managed through your organization's Azure Active Directory.
              </Typography>
            </VStack>
          </Box>
        </Card>
          </Container>
        </Box>
      </Box>
    </Flex>
  );
}

