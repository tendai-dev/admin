"use client";

import { 
  Box, 
  Container, 
  VStack, 
  HStack,
  Flex,
  Spinner
} from "@chakra-ui/react";
import { Button, Search, Typography, DataTable, Tag, IconWrapper } from "@/lib/mukuruImports";
import type { ColumnConfig } from "@mukuru/mukuru-react-components";
import { 
  FiSearch, 
  FiFilter, 
  FiDownload, 
  FiEye, 
  FiEdit,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
  FiBriefcase,
  FiHash,
  FiGlobe,
  FiShield,
  FiTrendingUp,
  FiUser,
  FiCalendar,
  FiMoreVertical
} from "react-icons/fi";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import AdminSidebar from "../../components/AdminSidebar";
import applicationsApi, { Application } from "../../lib/applicationsApi";
import workQueueApi from "../../lib/workQueueApi";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [exporting, setExporting] = useState(false);

  // Handler for search changes - Search component handles debouncing internally (500ms)
  const handleSearchChange = useCallback((query: string) => {
    setSearchTerm(query);
    // Search component already debounces, so we can call loadApplications directly
    loadApplications(query);
  }, []);

  const loadApplications = useCallback(async (search?: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await applicationsApi.getApplications({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: search || undefined,
        page: 1,
        pageSize: 1000, // Get all applications for display
      });
      
      setApplications(result.data);
    } catch (err) {
      console.error('Error loading applications:', err);
      setError(err instanceof Error ? err.message : 'Failed to load applications. Please ensure backend services are running.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadApplications(searchTerm);
  }, [statusFilter]); // Search changes handled by handleSearchChange

  const handleExport = async () => {
    try {
      setExporting(true);
      const blob = await applicationsApi.exportApplications({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: searchTerm || undefined,
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `applications_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error exporting applications:', err);
      setError(err instanceof Error ? err.message : 'Failed to export applications');
    } finally {
      setExporting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'blue';
      case 'IN_PROGRESS': return 'orange';
      case 'RISK_REVIEW': return 'red';
      case 'COMPLETE': return 'green';
      case 'DECLINED': return 'red';
      default: return 'gray';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'LOW': return 'green';
      case 'MEDIUM': return 'orange';
      case 'HIGH': return 'red';
      default: return 'gray';
    }
  };

  const filteredApplications = applications.filter(app => {
    const matchesSearch = app.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Define columns for DataTable
  const columns: ColumnConfig<Application>[] = [
    {
      field: 'companyName',
      header: 'Company Name',
      sortable: true,
      minWidth: '200px',
      render: (value: string | number, row: Application) => (
        <Typography 
          fontWeight="semibold" 
          color="gray.800" 
          fontSize="sm"
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '200px'
          }}
        >
          {value as string}
        </Typography>
      )
    },
    {
      field: 'id',
      header: 'Application ID',
      sortable: true,
      minWidth: '180px',
      render: (value) => (
        <Typography 
          fontSize="sm" 
          color="gray.600"
          fontFamily="mono"
          fontWeight="medium"
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '180px'
          }}
        >
          {value as string}
        </Typography>
      )
    },
    {
      field: 'status',
      header: 'Status',
      sortable: true,
      minWidth: '120px',
      render: (value) => {
        const status = (value as string) || 'SUBMITTED';
        const color = getStatusColor(status);
        const variant = color === 'green' ? 'success' : color === 'red' ? 'danger' : color === 'orange' ? 'warning' : 'info';
        return (
          <Tag variant={variant}>
            {status.replace('_', ' ')}
          </Tag>
        );
      }
    },
    {
      field: 'assignedTo',
      header: 'Assigned To',
      sortable: true,
      minWidth: '150px',
      render: (value, row) => {
        const assignedTo = (value as string) || "Unassigned";
        const isAssigned = assignedTo !== "Unassigned" && assignedTo;
        return (
          <HStack gap="2">
            <Box
              w="6"
              h="6"
              borderRadius="full"
              bg={isAssigned ? "orange.200" : "gray.200"}
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
            >
              <IconWrapper><FiUser size={16} color={isAssigned ? "#DD6B20" : "#9CA3AF"} /></IconWrapper>
            </Box>
            <Typography 
              fontSize="sm" 
              color={isAssigned ? "gray.700" : "gray.500"} 
              fontWeight="medium"
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '150px'
              }}
            >
              {assignedTo}
            </Typography>
          </HStack>
        );
      }
    }
  ];

  if (loading) {
    return (
      <Box>
        <AdminSidebar />
        <Box ml="240px" p="8" bg="gray.50" minH="100vh">
          <Flex justify="center" align="center" h="400px">
            <VStack gap="4">
              <Spinner size="xl" color="orange.500" />
              <Typography color="gray.600">Loading applications...</Typography>
            </VStack>
          </Flex>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <AdminSidebar />
      <Box ml="240px" p="8" bg="gray.50" minH="100vh">
        <Container maxW="7xl">
        <VStack gap="6" align="stretch">
          {/* Header */}
          <Flex justify="space-between" align="center">
            <VStack align="start" gap="1">
              <Typography fontSize="3xl" fontWeight="bold" color="gray.800">
                Applications Management
              </Typography>
              <Typography color="gray.600">
                Manage all partner and customer applications
              </Typography>
            </VStack>
            
            <HStack gap="3">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExport}
                disabled={exporting}
              >
                <IconWrapper><FiDownload size={16} /></IconWrapper>
                {exporting ? 'Exporting...' : 'Export'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
              >
                <IconWrapper><FiFilter size={16} /></IconWrapper>
                Filters
              </Button>
            </HStack>
          </Flex>

          {/* Error Alert */}
          {error && (
            <Box
              bg="red.50"
              border="1px"
              borderColor="red.200"
              borderRadius="md"
              p="4"
            >
              <HStack gap="3">
                <IconWrapper><FiAlertCircle size={20} color="#E53E3E" /></IconWrapper>
                <VStack align="start" gap="1">
                  <Typography fontWeight="semibold" color="red.800">
                    Error loading applications
                  </Typography>
                  <Typography fontSize="sm" color="red.700">
                    {error}
                  </Typography>
                </VStack>
              </HStack>
            </Box>
          )}

          {/* Search and Filters */}
          <Box 
            bg="white" 
            p="6" 
            borderRadius="xl" 
            boxShadow="0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)"
            border="1px solid"
            borderColor="gray.100"
          >
            <HStack gap="4">
              <Box flex="1" maxW="400px">
                <Search
                  placeholder="Search by company name or application ID..."
                  onSearchChange={handleSearchChange}
                />
              </Box>
              
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid #E2E8F0",
                  backgroundColor: "white",
                  color: "#1A202C",
                  fontWeight: "500",
                  fontSize: "14px",
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "#FB923C";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#E2E8F0";
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = "#FB923C";
                  e.currentTarget.style.boxShadow = "0 0 0 3px rgba(251, 146, 60, 0.1)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = "#E2E8F0";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <option value="ALL" style={{ color: "#1A202C" }}>All Status</option>
                <option value="SUBMITTED" style={{ color: "#1A202C" }}>Submitted</option>
                <option value="IN_PROGRESS" style={{ color: "#1A202C" }}>In Progress</option>
                <option value="RISK_REVIEW" style={{ color: "#1A202C" }}>Risk Review</option>
                <option value="COMPLETE" style={{ color: "#1A202C" }}>Complete</option>
                <option value="DECLINED" style={{ color: "#1A202C" }}>Declined</option>
              </select>
            </HStack>
          </Box>

          {/* Applications Table */}
            <Box 
              bg="white" 
              borderRadius="xl" 
              boxShadow="0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)"
              border="1px solid"
              borderColor="gray.100"
              overflow="hidden"
            >
            <DataTable
              data={filteredApplications as unknown as Record<string, unknown>[]}
              columns={columns as unknown as ColumnConfig<Record<string, unknown>>[]}
              loading={loading}
              emptyState={{
                message: applications.length === 0 
                  ? "No applications found" 
                  : "No applications match your search criteria",
                content: (
                  <VStack gap="4">
                    <IconWrapper><FiSearch size={48} color="#9CA3AF" /></IconWrapper>
                    <Typography fontSize="sm" color="gray.500">
                      {applications.length === 0
                        ? "Applications will appear here once they are created"
                        : "Try adjusting your search criteria or filters"}
                    </Typography>
                  </VStack>
                )
              }}
              actionColumn={{
                header: 'Actions',
                width: '200px',
                render: (row, index) => (
                      <HStack gap="2" justify="flex-end">
                        {/* Review Button - Primary action */}
                        <Button
                      variant="primary"
                          size="sm"
                          onClick={async () => {
                            try {
                          const appWithWorkItem = row as unknown as Application & { workItemId?: string };
                          const workItemId = appWithWorkItem.workItemId || appWithWorkItem.id;
                              window.location.href = `/review/${workItemId}`;
                            } catch (err) {
                              console.error('Error navigating to review:', err);
                          const app = row as unknown as Application;
                          window.location.href = `/applications/${app.id}`;
                            }
                          }}
                        >
                          <HStack gap="1">
                            <IconWrapper><FiShield size={16} /></IconWrapper>
                        <Typography fontSize="sm" whiteSpace="nowrap">Review</Typography>
                          </HStack>
                        </Button>
                        
                        {/* View Button - Secondary action */}
                    <Link href={`/applications/${row.id}`}>
                          <Button
                        variant="secondary"
                            size="sm"
                          >
                            <HStack gap="1">
                              <IconWrapper><FiEye size={16} /></IconWrapper>
                          <Typography fontSize="sm" whiteSpace="nowrap">View</Typography>
                            </HStack>
                          </Button>
                        </Link>
                      </HStack>
                )
              }}
              onRowClick={(row) => {
                const app = row as unknown as Application;
                window.location.href = `/applications/${app.id}`;
              }}
            />
            </Box>

        </VStack>
      </Container>
      </Box>
    </Box>
  );
}
