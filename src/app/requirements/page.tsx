"use client";

import {
  Box,
  VStack,
  HStack,
  Flex,
  Spinner
} from "@chakra-ui/react";
import { Search, Typography, Tag, Button, IconWrapper } from "@/lib/mukuruImports";
import { FiCheckSquare, FiPlus, FiEdit3, FiTrash2, FiSearch, FiX } from "react-icons/fi";
import AdminSidebar from "../../components/AdminSidebar";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { entityConfigApiService, Requirement } from "../../services/entityConfigApi";
import { SweetAlert } from "../../utils/sweetAlert";

export default function KYBRequirementsPage() {
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await entityConfigApiService.getRequirements(false);
      setRequirements(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load requirements';
      setError(errorMessage);
      console.error('Error loading requirements:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const result = await SweetAlert.confirm(
      'Delete Requirement',
      'Are you sure you want to delete this requirement? This action cannot be undone.',
      'Yes, delete it!',
      'Cancel'
    );

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeleting(id);
      SweetAlert.loading('Deleting...', 'Please wait while we delete the requirement.');
      
      await entityConfigApiService.deleteRequirement(id);
      setRequirements(prev => prev.filter(req => req.id !== id));
      
      SweetAlert.close();
      SweetAlert.success('Deleted!', 'Requirement has been deleted successfully.');
    } catch (err) {
      SweetAlert.close();
      SweetAlert.error('Delete Failed', 'Failed to delete requirement. Please try again.');
      console.error('Error deleting requirement:', err);
    } finally {
      setDeleting(null);
    }
  };

  const filteredRequirements = useMemo(() => {
    return requirements.filter(requirement => {
      // Status filter
      if (statusFilter !== "all") {
        const isActive = statusFilter === "active";
        if (requirement.isActive !== isActive) {
          return false;
        }
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          requirement.displayName.toLowerCase().includes(query) ||
          requirement.code.toLowerCase().includes(query) ||
          requirement.description?.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [requirements, searchQuery, statusFilter]);

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  // Design system tokens
  const tokens = {
    spacing: {
      xs: "4px",
      sm: "8px",
      md: "12px",
      lg: "16px",
      xl: "20px",
      "2xl": "24px",
      "3xl": "32px",
    },
    colors: {
      text: {
        primary: "#111827",
        secondary: "#374151",
        tertiary: "#6B7280",
      },
      border: {
        default: "#E5E7EB",
        hover: "#D1D5DB",
        focus: "#3B82F6",
      },
      bg: {
        white: "#FFFFFF",
        gray: {
          50: "#F9FAFB",
          100: "#F3F4F6",
        },
      },
    },
    typography: {
      heading: {
        size: "28px",
        weight: "600",
        lineHeight: "1.2",
        letterSpacing: "-0.02em",
      },
      section: {
        size: "16px",
        weight: "600",
        lineHeight: "1.4",
        letterSpacing: "-0.01em",
      },
      label: {
        size: "13px",
        weight: "500",
      },
      body: {
        size: "14px",
        weight: "400",
      },
      helper: {
        size: "12px",
        weight: "400",
      },
    },
    form: {
      inputHeight: "40px",
      borderRadius: "8px",
      cardRadius: "12px",
      cardPadding: "16px",
      fieldGap: "8px",
      labelInputGap: "4px",
      helperGap: "2px",
      sectionGap: "16px",
      fieldVerticalPadding: "4px",
    },
  };

  if (loading) {
    return (
      <Flex minH="100vh" bg="gray.50" overflow="hidden">
        <AdminSidebar />
        <Box 
          flex="1" 
          ml="224px" 
          h="100vh"
          display="flex" 
          alignItems="center" 
          justifyContent="center"
        >
          <VStack gap={tokens.spacing.lg}>
            <Spinner size="xl" color="orange.500" />
            <Typography color={tokens.colors.text.secondary} fontWeight="500">
              Loading requirements...
            </Typography>
          </VStack>
        </Box>
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" bg="gray.50" overflow="hidden">
      <AdminSidebar />
      
      {/* Main Content Area with Scroll */}
      <Box 
        flex="1" 
        ml="224px" 
        w="calc(100% - 224px)" 
        h="100vh"
        overflowY="auto"
        overflowX="hidden"
      >
        {/* Centered Container */}
        <Flex
          w="100%"
          justify="center"
          px={tokens.spacing["3xl"]}
          py={tokens.spacing.lg}
        >
          <Box 
            w="100%" 
            maxW="1200px"
            textAlign="left"
          >
            {/* Header */}
            <Box mb={tokens.spacing.md} w="100%">
              <HStack justify="space-between" align="flex-start" w="100%" mb={tokens.spacing.sm}>
                <Box flex="1">
                  <Typography 
                    fontSize={tokens.typography.heading.size}
                    fontWeight={tokens.typography.heading.weight}
                    color={tokens.colors.text.primary}
                    mb={tokens.spacing.xs}
                    lineHeight={tokens.typography.heading.lineHeight}
                    letterSpacing={tokens.typography.heading.letterSpacing}
                  >
                    KYB Requirements
                  </Typography>
                  <Typography 
                    fontSize={tokens.typography.body.size}
                    color={tokens.colors.text.tertiary}
                    lineHeight="1.5"
                    fontWeight={tokens.typography.body.weight}
                  >
                    Define and manage requirements for business verification
                  </Typography>
                </Box>
                <Link href="/requirements/create">
                  <Button 
                    variant="primary"
                    size="md"
                  >
                    <IconWrapper><FiPlus size={16} /></IconWrapper>
                    New Requirement
                  </Button>
                </Link>
              </HStack>
            </Box>

            {/* Form Content Container */}
            <VStack 
              gap={tokens.spacing.md} 
              align="stretch" 
              w="100%"
            >
              {/* Search and Filter Card */}
              <Box 
                bg={tokens.colors.bg.white}
                borderRadius={tokens.form.cardRadius}
                border="1px"
                borderColor={tokens.colors.border.default}
                boxShadow="0 1px 3px rgba(0,0,0,0.1)"
                p={tokens.form.cardPadding}
                w="100%"
              >
                <VStack align="stretch" gap={tokens.spacing.sm} w="100%">
                  <Typography 
                    fontSize={tokens.typography.section.size}
                    fontWeight={tokens.typography.section.weight}
                    color={tokens.colors.text.primary}
                    lineHeight={tokens.typography.section.lineHeight}
                    letterSpacing={tokens.typography.section.letterSpacing}
                    mb={tokens.spacing.xs}
                    textAlign="left"
                    w="100%"
                  >
                    Search & Filter
                  </Typography>
                  
                  <HStack gap={tokens.spacing.md} align="flex-end" w="100%">
                    <Box flex="1">
                      <Typography 
                        fontSize={tokens.typography.label.size}
                        fontWeight={tokens.typography.label.weight}
                        color={tokens.colors.text.secondary}
                        mb={tokens.form.labelInputGap}
                        textAlign="left"
                      >
                        Search requirements
                      </Typography>
                      <Box>
                        <Search
                          placeholder="Search by name, code, description, or type..."
                          onSearchChange={(query) => setSearchQuery(query)}
                        />
                      </Box>
                    </Box>

                    <Box minW="200px">
                      <Typography 
                        fontSize={tokens.typography.label.size}
                        fontWeight={tokens.typography.label.weight}
                        color={tokens.colors.text.secondary}
                        mb={tokens.form.labelInputGap}
                        textAlign="left"
                      >
                        Status Filter
                      </Typography>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: tokens.form.borderRadius,
                          border: `1px solid ${tokens.colors.border.default}`,
                          backgroundColor: tokens.colors.bg.gray[50],
                          fontSize: tokens.typography.body.size,
                          height: tokens.form.inputHeight,
                          color: tokens.colors.text.primary
                        }}
                      >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </Box>

                    {(searchQuery || statusFilter !== "all") && (
                      <Button
                        variant="secondary"
                        onClick={clearFilters}
                        size="md"
                      >
                        <IconWrapper><FiX size={16} /></IconWrapper>
                        Clear
                      </Button>
                    )}
                  </HStack>
                </VStack>
              </Box>

              {/* Results Summary */}
              <HStack justify="space-between" align="center" w="100%">
                <Typography 
                  fontSize={tokens.typography.section.size}
                  fontWeight={tokens.typography.section.weight}
                  color={tokens.colors.text.primary}
                >
                  Requirements ({filteredRequirements.length})
                </Typography>
                {filteredRequirements.length > 0 && (
                  <Typography 
                    fontSize={tokens.typography.helper.size}
                    color={tokens.colors.text.tertiary}
                    fontWeight={tokens.typography.helper.weight}
                  >
                    Showing {filteredRequirements.length} of {requirements.length} requirements
                  </Typography>
                )}
              </HStack>

              {/* Requirements Table */}
              {filteredRequirements.length === 0 ? (
                <Box 
                  bg={tokens.colors.bg.white}
                  borderRadius={tokens.form.cardRadius}
                  border="1px"
                  borderColor={tokens.colors.border.default}
                  boxShadow="0 1px 3px rgba(0,0,0,0.1)"
                  p={tokens.spacing["3xl"]}
                  textAlign="center"
                  w="100%"
                >
                  <VStack gap={tokens.spacing.lg}>
                    <Box 
                      p={tokens.spacing.lg} 
                      bg="blue.50" 
                      borderRadius="full" 
                      display="inline-block"
                    >
                      <FiCheckSquare size={32} color="#3182CE" />
                    </Box>
                    <VStack gap={tokens.spacing.md}>
                      <Typography 
                        fontSize={tokens.typography.section.size}
                        fontWeight={tokens.typography.section.weight}
                        color={tokens.colors.text.primary}
                      >
                        {searchQuery || statusFilter !== "all" ? "No matching requirements" : "No requirements yet"}
                      </Typography>
                      <Typography 
                        color={tokens.colors.text.tertiary}
                        maxW="400px"
                        fontSize={tokens.typography.body.size}
                        lineHeight="1.5"
                      >
                        {searchQuery || statusFilter !== "all" 
                          ? "Try adjusting your search criteria or filters to find what you're looking for."
                          : "Get started by creating your first requirement to define the information needed for business verification."
                        }
                      </Typography>
                    </VStack>
                    
                    {(searchQuery || statusFilter !== "all") && (
                      <Button 
                        variant="secondary" 
                        onClick={clearFilters} 
                        size="md"
                      >
                        <IconWrapper><FiX size={14} /></IconWrapper>
                        Clear Filters
                      </Button>
                    )}
                    
                    {!searchQuery && statusFilter === "all" && (
                      <Link href="/requirements/create">
                        <Button 
                          variant="primary"
                          size="md"
                        >
                          <IconWrapper><FiPlus size={16} /></IconWrapper>
                          Create First Requirement
                        </Button>
                      </Link>
                    )}
                  </VStack>
                </Box>
              ) : (
                <Box 
                  bg={tokens.colors.bg.white}
                  borderRadius={tokens.form.cardRadius}
                  border="1px"
                  borderColor={tokens.colors.border.default}
                  boxShadow="0 1px 3px rgba(0,0,0,0.1)"
                  overflow="hidden"
                  w="100%"
                >
                  <Box overflowX="auto">
                    <Box as="table" w="100%" style={{ borderCollapse: "collapse" }}>
                      <Box as="thead" bg={tokens.colors.bg.gray[50]}>
                        <Box as="tr" borderBottom="1px" borderColor={tokens.colors.border.default}>
                          <Box 
                            as="th" 
                            px={tokens.spacing.md}
                            py={tokens.spacing.md}
                            textAlign="left"
                            fontSize={tokens.typography.label.size}
                            fontWeight={tokens.typography.label.weight}
                            color={tokens.colors.text.secondary}
                          >
                            Requirement
                          </Box>
                          <Box 
                            as="th" 
                            px={tokens.spacing.md}
                            py={tokens.spacing.md}
                            textAlign="left"
                            fontSize={tokens.typography.label.size}
                            fontWeight={tokens.typography.label.weight}
                            color={tokens.colors.text.secondary}
                          >
                            Code
                          </Box>
                          <Box 
                            as="th" 
                            px={tokens.spacing.md}
                            py={tokens.spacing.md}
                            textAlign="left"
                            fontSize={tokens.typography.label.size}
                            fontWeight={tokens.typography.label.weight}
                            color={tokens.colors.text.secondary}
                          >
                            Type
                          </Box>
                          <Box 
                            as="th" 
                            px={tokens.spacing.md}
                            py={tokens.spacing.md}
                            textAlign="left"
                            fontSize={tokens.typography.label.size}
                            fontWeight={tokens.typography.label.weight}
                            color={tokens.colors.text.secondary}
                          >
                            Field Type
                          </Box>
                          <Box 
                            as="th" 
                            px={tokens.spacing.md}
                            py={tokens.spacing.md}
                            textAlign="left"
                            fontSize={tokens.typography.label.size}
                            fontWeight={tokens.typography.label.weight}
                            color={tokens.colors.text.secondary}
                          >
                            Status
                          </Box>
                          <Box 
                            as="th" 
                            px={tokens.spacing.md}
                            py={tokens.spacing.md}
                            textAlign="center"
                            fontSize={tokens.typography.label.size}
                            fontWeight={tokens.typography.label.weight}
                            color={tokens.colors.text.secondary}
                          >
                            Actions
                          </Box>
                        </Box>
                      </Box>
                      <Box as="tbody">
                        {filteredRequirements.map((requirement) => (
                          <Box 
                            as="tr" 
                            key={requirement.id}
                            borderBottom="1px"
                            borderColor={tokens.colors.border.default}
                            _hover={{ bg: tokens.colors.bg.gray[50] }}
                            transition="background 0.15s ease"
                          >
                            <Box as="td" px={tokens.spacing.md} py={tokens.spacing.md}>
                              <VStack align="start" gap={tokens.spacing.xs}>
                                <Typography 
                                  fontSize={tokens.typography.body.size}
                                  fontWeight={tokens.typography.label.weight}
                                  color={tokens.colors.text.primary}
                                  lineHeight="1.4"
                                >
                                  {requirement.displayName}
                                </Typography>
                                <Typography 
                                  fontSize={tokens.typography.helper.size}
                                  color={tokens.colors.text.tertiary}
                                  lineHeight="1.4"
                                  maxW="300px"
                                  style={{
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden"
                                  }}
                                >
                                  {requirement.description || "No description provided"}
                                </Typography>
                              </VStack>
                            </Box>
                            <Box as="td" px={tokens.spacing.md} py={tokens.spacing.md}>
                              <Typography 
                                fontSize={tokens.typography.body.size}
                                fontFamily="mono"
                                color={tokens.colors.text.secondary}
                              >
                                {requirement.code}
                              </Typography>
                            </Box>
                            <Box as="td" px={tokens.spacing.md} py={tokens.spacing.md}>
                              <Tag variant="info">
                                {requirement.type}
                              </Tag>
                            </Box>
                            <Box as="td" px={tokens.spacing.md} py={tokens.spacing.md}>
                              {requirement.fieldType ? (
                                <Tag variant="info">
                                  {requirement.fieldType}
                                </Tag>
                              ) : (
                                <Typography fontSize={tokens.typography.body.size} color={tokens.colors.text.tertiary}>
                                  -
                                </Typography>
                              )}
                            </Box>
                            <Box as="td" px={tokens.spacing.md} py={tokens.spacing.md}>
                              <Tag
                                variant={requirement.isActive ? "success" : "inactive"}
                              >
                                {requirement.isActive ? "Active" : "Inactive"}
                              </Tag>
                            </Box>
                            <Box as="td" px={tokens.spacing.md} py={tokens.spacing.md} textAlign="center">
                              <HStack gap={tokens.spacing.sm} justify="center">
                                <Link href={`/requirements/edit/${requirement.id}`}>
                                  <Button 
                                    size="icon"
                                    variant="secondary"
                                  >
                                    <IconWrapper><FiEdit3 size={14} /></IconWrapper>
                                  </Button>
                                </Link>
                                <Button
                                  size="icon"
                                  variant="secondary"
                                  onClick={() => handleDelete(requirement.id)}
                                  disabled={deleting === requirement.id}
                                >
                                  <IconWrapper><FiTrash2 size={14} /></IconWrapper>
                                </Button>
                              </HStack>
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  </Box>
                </Box>
              )}
            </VStack>
          </Box>
        </Flex>
      </Box>
    </Flex>
  );
}
